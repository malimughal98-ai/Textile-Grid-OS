import re

def fix_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    original = content
    # Fix: ( variable ?? 0) -> (variable ?? 0) for simple identifiers
    content = re.sub(
        r'\(\s+([a-zA-Z_$][a-zA-Z0-9_$]*(?:\.[a-zA-Z_$][a-zA-Z0-9_$]*)*)\s*\?\?\s*0\s*\)',
        r'(\1 ?? 0)',
        content
    )
    # Fix: (( expr ) ?? 0) -> ((expr) ?? 0) for parenthesized expressions
    content = re.sub(
        r'\(\(\s+([^)]+)\s*\)\s*\?\?\s*0\s*\)',
        r'((\1) ?? 0)',
        content
    )
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'Fixed: {filepath}')
    else:
        print(f'No spacing issues: {filepath}')

fix_file('src/App.tsx')
