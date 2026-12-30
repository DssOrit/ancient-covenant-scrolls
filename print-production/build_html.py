import json, sys, os

REPO = '/home/user/ancient-covenant-scrolls'
OUT = '/tmp/claude-0/s/444776274084/scratchpad/printbuild'

# PLACEHOLDER values, not confirmed by FIG or Printgroup.pt. Replace once
# the printer gives exact trim/bleed/gutter/safe-margin specs, then rerun.
TRIM_W_MM = 178
TRIM_H_MM = 254
MARGIN_TOP_BOTTOM_MM = 20
MARGIN_LEFT_RIGHT_MM = 22

NAVIDS = ['file_1', 'file_2', 'file_3', 'file_4', 'file_5', 'file_6', 'file_7', 'file_8', 'file_9', 'file_10', 'file_11', 'file_12', 'file_13', 'file_115', 'file_14', 'file_16', 'file_17', 'file_20', 'file_21', 'file_22', 'file_23', 'file_24', 'file_25', 'file_26', 'file_27', 'file_28', 'file_29', 'file_30', 'file_31', 'file_32', 'file_33', 'file_34', 'file_35', 'file_36', 'file_37', 'file_38', 'file_39', 'file_40', 'file_41', 'file_42', 'file_43', 'file_44', 'file_45', 'file_46', 'file_47', 'file_48', 'file_49', 'file_50', 'file_51', 'file_52', 'file_53', 'file_54', 'file_55', 'file_56', 'file_57', 'file_58', 'file_59', 'file_60', 'file_61', 'file_62', 'file_63', 'file_64', 'file_65', 'file_66', 'file_67', 'file_68', 'file_69', 'file_70', 'file_71', 'file_72', 'file_73', 'file_74', 'file_75', 'file_76', 'file_77', 'file_78', 'file_79', 'file_80', 'file_81', 'file_82', 'file_83', 'file_84', 'file_85', 'file_86', 'file_87', 'file_88', 'file_89', 'file_90', 'file_91', 'file_92', 'file_94', 'file_18']

BOOKS = {
  'book1_torah': NAVIDS[0:12],
  'book2_chanokh_yovelim': NAVIDS[12:17],
  'book3_neviim_rishonim': NAVIDS[17:39],
  'book4_neviim_acharonim': NAVIDS[39:62],
  'book5_ketuvim_pt1': NAVIDS[62:77],
  'book6_ketuvim_pt2': NAVIDS[77:92],
}

SHELL = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
@page {{ size: {trim_w}mm {trim_h}mm; margin: {m_tb}mm {m_lr}mm; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; }}
body {{ font-family: Arial, sans-serif; font-size: 10.5pt; background: #fff; color: #111; line-height: 1.65; }}
#content p {{ font-family: Arial; line-height: 1.65; font-size: 10.5pt; margin: .1em 0; }}
.al-paleo {{ font-family: "Segoe UI Historic","Noto Sans Phoenician",serif; }}
#content {{ page-break-after: auto; }}
.acr-section-break {{ page-break-before: always; }}
</style>
</head>
<body>
<div id="content">
{body}
</div>
</body>
</html>
"""

def build(book_key, file_ids):
    parts = []
    for i, fid in enumerate(file_ids):
        d = json.load(open(os.path.join(REPO, 'data', f'{fid}.json'), encoding='utf-8'))
        html = d['html']
        if i > 0:
            parts.append('<div class="acr-section-break"></div>')
        parts.append(html)
    full = SHELL.format(body='\n'.join(parts), trim_w=TRIM_W_MM, trim_h=TRIM_H_MM,
                         m_tb=MARGIN_TOP_BOTTOM_MM, m_lr=MARGIN_LEFT_RIGHT_MM)
    outpath = os.path.join(OUT, f'{book_key}.html')
    with open(outpath, 'w', encoding='utf-8') as f:
        f.write(full)
    return outpath

if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else None
    for k, v in BOOKS.items():
        if target and k != target:
            continue
        p = build(k, v)
        print(k, '->', p, len(v), 'files')
