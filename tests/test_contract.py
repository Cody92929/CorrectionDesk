import json
from pathlib import Path

import pytest
from gltest.direct import VMContext, create_address, deploy_contract


HERE = Path(__file__).resolve().parent
CONTRACT = HERE.parent / "contracts/correction_desk.py"
DOI = "10.1371/journal.pone.0316746"
STUDY = "10.1371/journal.pone.0241069"


@pytest.fixture
def env():
    vm = VMContext()
    vm.sender = create_address("research editor")
    vm.check_pickling = True
    with vm.activate():
        yield vm, deploy_contract(CONTRACT, vm, sdk_version="v0.2.16")


def evidence(vm, label, wrong_doi=False):
    crossref = (HERE / f"fixtures/crossref-{label}.json").read_text()
    plos = json.loads((HERE / f"fixtures/plos-{label}.json").read_text())
    if wrong_doi:
        plos["response"]["docs"][0]["id"] = STUDY
    vm.mock_web(r"api\.crossref\.org/works/", {"status": 200, "body": crossref})
    vm.mock_web(r"api\.plos\.org/search", {"status": 200, "body": json.dumps(plos)})


def model(vm, route):
    vm.mock_llm("CorrectionDesk editorial policy", json.dumps(json.dumps({"route": route})))


def test_captures_real_reference_and_returns_the_same_id_for_identical_evidence(env):
    vm, c = env
    evidence(vm, "affiliation")
    model(vm, "METADATA_ONLY")
    key = c.review_notice(" " + DOI.upper())
    assert vm.run_validator()
    item = json.loads(c.get_report(key))
    assert item["evidence"]["original_doi"] == "10.1371/journal.pone.0288966"
    assert item["route"] == "METADATA_ONLY"
    assert json.loads(c.get_latest(DOI)) == item
    assert c.review_notice(DOI) == key
    assert len(json.loads(c.list_reports(12))) == 1


def test_failure_to_bind_the_two_sources_leaves_no_report(env):
    vm, c = env
    evidence(vm, "affiliation", wrong_doi=True)
    with vm.expect_revert("matching, supported notice evidence"):
        c.review_notice(DOI)
    assert c.get_latest(DOI) == "null"
    with vm.expect_revert("PLOS ONE notice DOI"):
        c.review_notice(DOI + "?host=example.com")


def test_date_and_study_details_come_from_real_notice_and_models_must_agree(env):
    vm, c = env
    evidence(vm, "study")
    model(vm, "RECHECK_EVIDENCE")
    key = c.review_notice(STUDY)
    record = json.loads(c.get_report(key))
    assert "number of participants" in record["evidence"]["body"]
    assert record["evidence"]["date"] == "2021-01-27"
    vm.clear_mocks()
    evidence(vm, "study")
    model(vm, "METADATA_ONLY")
    assert not vm.run_validator()
