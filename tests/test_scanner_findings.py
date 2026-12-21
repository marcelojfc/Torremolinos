"""A source that cannot be reached must never be announced as new agenda data."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import scan_events
import scanner_issue

DOWN={"reachable":False,"error":"HTTP Error 403: Forbidden"}
def acogat(*titles):
    return {"reachable":True,"discovery":{"headings":list(titles),"unrecognized_headings":list(titles)}}
def dates(status,found=None):
    return {"reachable":True,"dateCheck":{"status":status,"found":found}}
def keys(**sources):
    return scan_events.finding_keys({"sourceResults":sources})

class FindingsTest(unittest.TestCase):
    def test_unreachable_source_is_not_a_finding(self):
        self.assertEqual(keys(acogat=DOWN,madbear=dates("same")),[])
    def test_total_blackout_is_one_stable_finding(self):
        other={"reachable":False,"error":"timeout"}
        self.assertEqual(len(keys(acogat=DOWN,madbear=DOWN)),1)
        self.assertEqual(keys(acogat=DOWN,madbear=DOWN),keys(acogat=other,madbear=other))
    def test_each_new_title_and_date_change_is_a_finding(self):
        self.assertEqual(len(keys(acogat=acogat("One","Two"),madbear=dates("different",["2027-08-01","2027-08-02"]))),3)
    def test_flapping_source_is_announced_once(self):
        seen=[];announced=[]
        for day in (acogat("Party"),DOWN,acogat("Party"),DOWN,acogat("Party","Gala")):
            found=keys(acogat=day,madbear=dates("same"))
            fresh=scanner_issue.new(found,seen);announced.append(len(fresh))
            if fresh:seen=scanner_issue.known(scanner_issue.body("report",found,seen))
        self.assertEqual(announced,[1,0,0,0,1])
    def test_issue_without_marker_has_no_known_findings(self):
        self.assertEqual(scanner_issue.known("old <!-- scanner-digest:48728bdd141eec5b -->"),[])

if __name__=="__main__":unittest.main()
