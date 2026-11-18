import { locale } from 'dayjs';
import 'dayjs/locale/zh-cn';

/**
 * Set dayjs locale
 */
export function setDayjsLocale() {
  locale('zh-cn');
}
