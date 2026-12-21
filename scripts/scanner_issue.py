#!/usr/bin/env python3
"""Remember which scanner findings the editorial issue has already announced."""
from pathlib import Path
import re
import sys

MARKER=re.compile(r"<!-- scanner-findings:([0-9a-f ]*) -->")
def known(body):
    return sorted({key for group in MARKER.findall(body) for key in group.split()})
def new(findings,seen):
    return sorted(set(findings)-set(seen))
def body(report,findings,seen):
    keys=" ".join(sorted(set(findings)|set(seen)))
    return f"{report.rstrip()}\n\n<!-- scanner-findings:{keys} -->\n"
def read(path):return Path(path).read_text("utf-8")
def main(args):
    command,*paths=args
    if command=="known":print("\n".join(known(read(paths[0]))))
    elif command=="new":print(len(new(read(paths[0]).split(),read(paths[1]).split())))
    elif command=="body":print(body(read(paths[0]),read(paths[1]).split(),read(paths[2]).split()),end="")
    else:raise SystemExit("Unknown command: "+command)
if __name__=="__main__":main(sys.argv[1:])
