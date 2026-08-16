import re

def find_receiver_start(content, dot_pos):
    j = dot_pos - 1
    # Do NOT skip whitespace before dot - stop at it
    # If it ends with ), find matching ( and include what comes before
    if j >= 0 and content[j] == ')':
        paren_depth = 1
        j -= 1
        while j >= 0 and paren_depth > 0:
            if content[j] == ')':
                paren_depth += 1
            elif content[j] == '(':
                paren_depth -= 1
            j -= 1
        # j is before the matching (
        # Continue to include what comes before (e.g., Math.floor)
        while j >= 0 and content[j] in ' \t':
            j -= 1
        while j >= 0:
            c = content[j]
            if c.isalnum() or c in '_$':
                j -= 1
            elif c == '.':
                j -= 1
            elif c == ']':
                bd = 1
                j -= 1
                while j >= 0 and bd > 0:
                    if content[j] == ']': bd += 1
                    elif content[j] == '[': bd -= 1
                    j -= 1
            else:
                break
        return j + 1
    if j >= 0 and content[j] == ']':
        bd = 1
        j -= 1
        while j >= 0 and bd > 0:
            if content[j] == ']': bd += 1
            elif content[j] == '[': bd -= 1
            j -= 1
        # Continue to include what comes before
        while j >= 0 and content[j] in ' \t':
            j -= 1
        while j >= 0:
            c = content[j]
            if c.isalnum() or c in '_$':
                j -= 1
            elif c == '.':
                j -= 1
            elif c == ']':
                bd = 1
                j -= 1
                while j >= 0 and bd > 0:
                    if content[j] == ']': bd += 1
                    elif content[j] == '[': bd -= 1
                    j -= 1
            else:
                break
        return j + 1
    # Simple identifier or property access chain - STOP at whitespace
    while j >= 0:
        c = content[j]
        if c.isalnum() or c in '_$':
            j -= 1
        elif c == '.':
            j -= 1
        elif c == ']':
            bd = 1
            j -= 1
            while j >= 0 and bd > 0:
                if content[j] == ']': bd += 1
                elif content[j] == '[': bd -= 1
                j -= 1
        else:
            # Stop at any non-identifier char, including whitespace
            break
    return j + 1

def add_guards_to_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    original = content
    for method_name in ['toLocaleString', 'toFixed']:
        pattern_str = f'.{method_name}('
        occurrences = []
        idx = 0
        while True:
            idx = content.find(pattern_str, idx)
            if idx == -1:
                break
            occurrences.append(idx)
            idx += len(pattern_str)
        for dot_idx in reversed(occurrences):
            receiver_start = find_receiver_start(content, dot_idx)
            receiver = content[receiver_start:dot_idx]
            if not receiver or ('??' in receiver and receiver.startswith('(')):
                continue
            # Skip comment lines (simple heuristic: line starts with //)
            line_start = content.rfind('\n', 0, receiver_start)
            line_start = 0 if line_start == -1 else line_start + 1
            line_before = content[line_start:receiver_start]
            if '//' in line_before:
                continue
            if receiver.startswith('(') and receiver.endswith(')'):
                inner = receiver[1:-1]
                new_receiver = f'(({inner}) ?? 0)'
            else:
                new_receiver = f'({receiver} ?? 0)'
            content = content[:receiver_start] + new_receiver + content[dot_idx:]
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'Updated: {filepath}')
    else:
        print(f'No changes: {filepath}')

for filepath in ['src/components/FactoryProfileModal.tsx', 'src/lib/costCalculator.ts']:
    add_guards_to_file(filepath)
