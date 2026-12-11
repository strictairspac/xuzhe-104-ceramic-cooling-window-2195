import type { Field, Scenario } from '../core/types'

export const controls: Field[] = [
  {
    "key": "lower",
    "label": "温区下界",
    "type": "number",
    "unit": "°C",
    "min": 0,
    "max": 400,
    "step": 0.1
  },
  {
    "key": "upper",
    "label": "温区上界",
    "type": "number",
    "unit": "°C",
    "min": 0,
    "max": 400,
    "step": 0.1
  },
  {
    "key": "slope",
    "label": "温降复核门槛",
    "type": "number",
    "unit": "°C/min",
    "min": 0.1,
    "max": 50,
    "step": 0.1
  },
  {
    "key": "hold",
    "label": "最短区内停留",
    "type": "number",
    "unit": "min",
    "min": 0,
    "max": 1440,
    "step": 0.1
  }
]

export const scenarios: Scenario[] = [
  {
    "name": "课堂读图",
    "description": "用宽温区和常规斜率观察。",
    "values": {
      "lower": 75,
      "upper": 102,
      "slope": 2.5,
      "hold": 15
    }
  },
  {
    "name": "窄温区检查",
    "description": "关注 85–95 度附近的短区间和快速温降。",
    "values": {
      "lower": 85,
      "upper": 95,
      "slope": 1,
      "hold": 15
    }
  },
  {
    "name": "低温停留",
    "description": "检查末段慢降。",
    "values": {
      "lower": 55,
      "upper": 65,
      "slope": 3,
      "hold": 5
    }
  }
]
