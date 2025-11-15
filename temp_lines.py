from pathlib import Path
lines = Path('montajui-frontend/src/components/equipment/EquipmentList.tsx').read_text().splitlines()
for i in range(1,201):
    print(f'{i}:{lines[i-1]}')
