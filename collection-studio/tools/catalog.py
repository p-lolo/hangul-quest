from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'art'
OUT = ROOT / 'web'
groups = {key: [] for key in ('wear','head','fx','room','pet','cut')}
for line in (ART/'catalog.txt').read_text().splitlines():
    if line.split()[0] in groups:
        group, series = line.split()
        items = groups[group]
    else:
        rarity, name, design = line.split()
        n = len(items)+1
        items.append(dict(id=f'csb-{group}-{n:02}', name=name, group=group, series=series,
                          rarity=rarity, design=design, reward='昇級候補' if n in (1,10,19) else '抽選候補'))
assert list(map(len,groups.values())) == [24,20,12,30,10,6]
