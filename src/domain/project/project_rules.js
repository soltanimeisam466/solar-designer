import { text, number, oneOf } from '../../core/validation/checks.js';
import { USER_LEVELS } from '../../core/constants/enums.js';

// قاعده‌های اعتبارسنجی فیلدهای پروژه. هم مخزن داده و هم فرم از همین‌جا استفاده می‌کنند تا پیام‌ها یکسان بمانند.
export const PROJECT_RULES = {
  project_name: (v) => text('project_name', v, { required: true, max: 200 }),
  customer: (v) => text('customer', v, { max: 200 }),
  location: (v) => text('location', v, { max: 300 }),
  latitude: (v) => number('latitude', v, { min: -90, max: 90 }),
  longitude: (v) => number('longitude', v, { min: -180, max: 180 }),
  altitude: (v) => number('altitude', v, { min: -500, max: 9000 }),
  usage_type: (v) => text('usage_type', v, { max: 100 }),
  user_level: (v) => oneOf('user_level', v, USER_LEVELS, { required: true })
};
