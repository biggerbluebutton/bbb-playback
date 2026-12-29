import { styles } from 'config';
import { ROUTER } from './constants';
import logger from './logger';

// `color=<hex>` is the accent color, instead of the pink: three or six digits,
// with or without the "#" (%23 in a URL). Its red, green and blue
const getColor = () => {
  const param = getSearchParam('color');
  if (!param) return null;

  const match = param.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;

  const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];

  return digits.match(/../g).map(channel => parseInt(channel, 16));
};

const getFrequency = () => {
  const param = getSearchParam('f');

  if (param) return parseFloat(param);

  return null;
};

const getLayout = () => {
  const param = getSearchParam('l');

  if (param) return param;

  return null;
};

const getMediaPath = () => {
  const param = getSearchParam('p');

  let mediaPath = '';
  if (param) mediaPath = param;

  return mediaPath;
};

const getSearchParam = (name) => {
  const params = new URLSearchParams(window.location.search);

  if (params && params.has(name)) {
    const param = params.get(name);

    return param;
  }

  return null;
};

// `share=0` hides what gives the viewer a link to the recording
const getShare = () => getSearchParam('share') !== '0';

const getStyle = () => {
  const param = getSearchParam('s');
  const { url } = styles;

  let style = styles.default ? `${url}/${styles.default}.css` : null;
  if (param) {
    const { valid } = styles;
    if (valid.includes(param)) {
      style = `${url}/${param}.css`;
    }
  }

  return style;
};

const getTime = () => {
  const param = getSearchParam('t');

  if (param) return parseTimeToSeconds(param);

  return null;
};

const parseRecordId = params => {
  if (!ROUTER) return 'local';

  if (params) {
    const { recordId } = params;
    if (recordId) {
      const regex = /^[a-z0-9]{40}-[0-9]{13}$/;

      if (recordId.match(regex)) return recordId;
    }
  }

  logger.error('missing', 'recordId');

  return null;
};

const parseTimeToSeconds = time => {
  const patterns = [
    /^(\d+)h(\d+)m(\d+)s$/,
    /^(\d+)m(\d+)s$/,
    /^(\d+)s$/,
  ];

  for (let i = 0; i < patterns.length; i++) {
    if (time.match(patterns[i])) {
      const hours = time.match(/(\d+)h/);
      const minutes = time.match(/(\d+)m/);
      const seconds = time.match(/(\d+)s/);

      let timeToSeconds = 0;

      if (hours) {
        const h = parseInt(hours[1], 10);
        if (h >= 0) timeToSeconds += h * 3600;
      }

      if (minutes) {
        const m = parseInt(minutes[1], 10);
        if (m >= 0 && m < 60) {
          timeToSeconds += m * 60;
        } else {
          return null;
        }
      }

      if (seconds) {
        const s = parseInt(seconds[1], 10);
        if (s >= 0 && s < 60) {
          timeToSeconds += s;
        } else {
          return null;
        }
      }

      return timeToSeconds;
    }
  }

  return null;
};

export {
  getColor,
  getFrequency,
  getLayout,
  getMediaPath,
  getShare,
  getStyle,
  getSearchParam,
  getTime,
  parseRecordId,
  parseTimeToSeconds,
};
