from pathlib import Path
lines = Path('montajui-frontend/src/components/equipment/EquipmentList.tsx').read_text().splitlines()
for i in range(320, 420):
    print(f'{i}:{lines[i-1]}')
