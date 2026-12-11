import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {
    "key": "minute",
    "label": "经过时间",
    "type": "number",
    "unit": "min",
    "min": 0,
    "max": 1440,
    "step": 0.1
  },
  {
    "key": "temperature",
    "label": "模拟温度",
    "type": "number",
    "unit": "°C",
    "min": 0,
    "max": 400,
    "step": 0.1
  }
]

export const seedRecords: Item[] = [
  {
    "id": "104-1",
    "name": "关门计时",
    "group": "课堂曲线",
    "note": "模拟起点。",
    "values": {
      "minute": 0,
      "temperature": 132
    }
  },
  {
    "id": "104-2",
    "name": "十分钟记录",
    "group": "课堂曲线",
    "note": "风门完全闭合。",
    "values": {
      "minute": 10,
      "temperature": 111
    }
  },
  {
    "id": "104-3",
    "name": "二十五分钟记录",
    "group": "课堂曲线",
    "note": "首次经过温区上沿。",
    "values": {
      "minute": 25,
      "temperature": 95
    }
  },
  {
    "id": "104-4",
    "name": "三十六分钟记录",
    "group": "课堂曲线",
    "note": "靠近目标区间中心。",
    "values": {
      "minute": 36,
      "temperature": 84
    }
  },
  {
    "id": "104-5",
    "name": "四十七分钟记录",
    "group": "课堂曲线",
    "note": "温区下沿附近。",
    "values": {
      "minute": 47,
      "temperature": 76
    }
  },
  {
    "id": "104-6",
    "name": "六十二分钟记录",
    "group": "课堂曲线",
    "note": "低于指定温区。",
    "values": {
      "minute": 62,
      "temperature": 62
    }
  },
  {
    "id": "104-7",
    "name": "八十五分钟记录",
    "group": "课堂曲线",
    "note": "延长观察。",
    "values": {
      "minute": 85,
      "temperature": 53
    }
  }
]
