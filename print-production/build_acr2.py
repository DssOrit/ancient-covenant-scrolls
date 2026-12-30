import json

NAVIDS = ["file_1","file_2","file_3","file_4","file_5","file_6","file_7","file_8","file_9","file_10","file_11","file_12","file_15","file_16","file_17","file_18","file_19","file_20","file_21","file_22","file_23","file_24","file_25","file_26","file_27","file_28","file_29","file_30","file_31","file_32","file_33"]

# PLACEHOLDER values, not confirmed by FIG or Printgroup.pt. Replace once
# the printer gives exact trim/bleed/gutter/safe-margin specs, then rerun.
TRIM_W_MM = 178
TRIM_H_MM = 254
MARGIN_TOP_BOTTOM_MM = 20
MARGIN_LEFT_RIGHT_MM = 22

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

parts = []
for fid in NAVIDS:
    with open(f"/home/user/ancient-covenant-scrolls/ACR2/data/{fid}.json", encoding="utf-8") as f:
        d = json.load(f)
    parts.append('<div class="acr-section-break"></div>' if parts else '')
    parts.append(d["html"])

body = "\n".join(parts)
out = SHELL.format(body=body, trim_w=TRIM_W_MM, trim_h=TRIM_H_MM,
                    m_tb=MARGIN_TOP_BOTTOM_MM, m_lr=MARGIN_LEFT_RIGHT_MM)
with open("/tmp/claude-0/s/444776274084/scratchpad/printbuild/acr2.html", "w", encoding="utf-8") as f:
    f.write(out)
print("acr2.html written,", len(NAVIDS), "files")
