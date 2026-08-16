import re, os, shutil

MONTH_MAP = {
    '01': '08', '02': '09', '03': '10', '04': '11', '05': '12',
    '06': '01', '07': '02', '08': '03', '09': '04', '10': '05', '11': '06', '12': '07'
}

DL_MAP = {'01':'08','02':'09','03':'10','04':'11','05':'12','06':'01','07':'02','08':'03','09':'04','10':'05','11':'06','12':'07'}

def replace_iso_date(content):
    content = re.sub(r"BUILD: 2024-08-14-11-20-FRESH", "BUILD: 2026-08-14-11-20-FRESH", content)
    content = re.sub(r"v2024-08-14-fresh", "v2026-08-14-fresh", content)

    def repl_2024(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2024-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2024, content)

    def repl_2023(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2023-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2023, content)

    def repl_2025(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2025-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2025, content)

    def repl_2022(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2022-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2022, content)

    def repl_2021(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2021-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2021, content)

    def repl_2020(m):
        mo = m.group(1)
        return f"2026-{MONTH_MAP[mo]}-{m.group(2)}"
    content = re.sub(r"2020-(0[1-9]|1[0-2])-(\d{2})(?!\d)", repl_2020, content)

    return content

def replace_other_patterns(content):
    content = re.sub(r"PO-2024-", "PO-2026-", content)
    content = re.sub(r"RFQ-2024-", "RFQ-2026-", content)
    for prefix in ['BD', 'SG', 'IS', 'PT', 'TR', 'IN', 'LK', 'ID', 'ET', 'MA', 'BR', 'AU']:
        content = re.sub(rf"{prefix}-2024-", f"{prefix}-2026-", content)
    for prefix in ['NC', 'CA', 'ISS']:
        content = re.sub(rf"{prefix}-2024-", f"{prefix}-2026-", content)
    def repl_dl(m):
        return f"DL-26{DL_MAP[m.group(1)]}-"
    content = re.sub(r"DL-24(0[1-9]|1[0-2])-", repl_dl, content)
    content = re.sub(r"DPP-2024-", "DPP-2026-", content)
    content = re.sub(r"EPR-([A-Z]{2})-2024-", r"EPR-\1-2026-", content)
    content = re.sub(r"dpp-2024-", "dpp-2026-", content)
    content = re.sub(r"-2024-(\d{3})", r"-2026-\1", content)
    content = re.sub(r"202400001", "202600001", content)
    content = re.sub(r"year: 2022", "year: 2026", content)
    content = re.sub(r"year: 2023", "year: 2027", content)
    content = re.sub(r"year: 2021", "year: 2025", content)
    content = re.sub(r"year: 2020", "year: 2024", content)
    content = re.sub(r"2020 \+ Math\.floor\(Math\.random\(\) \* 4\)", "2024 + Math.floor(Math.random() * 4)", content)
    content = re.sub(r"by 2025", "by 2027", content)
    content = re.sub(r"completed in 2021", "completed in 2026", content)
    content = re.sub(r"Best Sustainable Factory 2023", "Best Sustainable Factory 2026", content)
    content = re.sub(r"Higg Index Top Performer 2024", "Higg Index Top Performer 2026", content)
    content = re.sub(r"UK EPR \(2024\)", "UK EPR (2026)", content)
    for y in range(2023, 1889, -1):
        content = re.sub(rf"founded: {y}", f"founded: {y+2}", content)
    return content

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    original = content
    content = replace_iso_date(content)
    content = replace_other_patterns(content)
    if content != original:
        # Delete and rewrite to handle permission issues
        if os.path.exists(filepath):
            os.remove(filepath)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated: {filepath}")
    else:
        print(f"No changes: {filepath}")

if __name__ == '__main__':
    files = [
        'src/App.tsx',
        'src/components/FactoryProfileModal.tsx',
        'src/data/factoryProfiles.ts',
        'src/lib/costCalculator.ts',
        'src/data/mockData.ts',
        'src/main.tsx',
    ]
    for f in files:
        if os.path.exists(f):
            process_file(f)
        else:
            print(f"Missing: {f}")
