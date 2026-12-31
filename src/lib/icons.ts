// Material Symbols (Google, Apache 2.0) — estilo Rounded, peso 400. SVGs locais, sem CDN.
// Guardamos so o atributo `d` do <path>: renderizado como atributo React ou em HTML de constantes do app.
import removeRoadSvg from '@material-symbols/svg-400/rounded/remove_road.svg?raw';
import lightbulbSvg from '@material-symbols/svg-400/rounded/lightbulb.svg?raw';
import deleteSvg from '@material-symbols/svg-400/rounded/delete.svg?raw';
import accessibleSvg from '@material-symbols/svg-400/rounded/accessible.svg?raw';
import pestControlSvg from '@material-symbols/svg-400/rounded/pest_control.svg?raw';
import errorSvg from '@material-symbols/svg-400/rounded/error.svg?raw';
import inboxSvg from '@material-symbols/svg-400/rounded/inbox.svg?raw';
import manageSearchSvg from '@material-symbols/svg-400/rounded/manage_search.svg?raw';
import taskAltSvg from '@material-symbols/svg-400/rounded/task_alt.svg?raw';
import addSvg from '@material-symbols/svg-400/rounded/add.svg?raw';
import arrowBackSvg from '@material-symbols/svg-400/rounded/arrow_back.svg?raw';
import searchSvg from '@material-symbols/svg-400/rounded/search.svg?raw';
import closeSvg from '@material-symbols/svg-400/rounded/close.svg?raw';
import checkSvg from '@material-symbols/svg-400/rounded/check.svg?raw';
import photoCameraSvg from '@material-symbols/svg-400/rounded/photo_camera.svg?raw';
import imageSvg from '@material-symbols/svg-400/rounded/image.svg?raw';
import myLocationSvg from '@material-symbols/svg-400/rounded/my_location.svg?raw';
import locationOnSvg from '@material-symbols/svg-400/rounded/location_on.svg?raw';
import micSvg from '@material-symbols/svg-400/rounded/mic.svg?raw';
import stopSvg from '@material-symbols/svg-400/rounded/stop.svg?raw';
import contentCopySvg from '@material-symbols/svg-400/rounded/content_copy.svg?raw';
import shareSvg from '@material-symbols/svg-400/rounded/share.svg?raw';
import mapSvg from '@material-symbols/svg-400/rounded/map.svg?raw';
import visibilitySvg from '@material-symbols/svg-400/rounded/visibility.svg?raw';
import thumbUpSvg from '@material-symbols/svg-400/rounded/thumb_up.svg?raw';
import thumbDownSvg from '@material-symbols/svg-400/rounded/thumb_down.svg?raw';
import localFireDepartmentSvg from '@material-symbols/svg-400/rounded/local_fire_department.svg?raw';
import warningSvg from '@material-symbols/svg-400/rounded/warning.svg?raw';
import undoSvg from '@material-symbols/svg-400/rounded/undo.svg?raw';
import logoutSvg from '@material-symbols/svg-400/rounded/logout.svg?raw';
import layersSvg from '@material-symbols/svg-400/rounded/layers.svg?raw';
import thermostatSvg from '@material-symbols/svg-400/rounded/thermostat.svg?raw';
import wifiOffSvg from '@material-symbols/svg-400/rounded/wifi_off.svg?raw';
import cloudUploadSvg from '@material-symbols/svg-400/rounded/cloud_upload.svg?raw';
import scheduleSvg from '@material-symbols/svg-400/rounded/schedule.svg?raw';
import chatSvg from '@material-symbols/svg-400/rounded/chat.svg?raw';
import shieldSvg from '@material-symbols/svg-400/rounded/shield.svg?raw';
import infoSvg from '@material-symbols/svg-400/rounded/info.svg?raw';
import chevronRightSvg from '@material-symbols/svg-400/rounded/chevron_right.svg?raw';
import downloadDoneSvg from '@material-symbols/svg-400/rounded/download_done.svg?raw';
import personSvg from '@material-symbols/svg-400/rounded/person.svg?raw';
import lockSvg from '@material-symbols/svg-400/rounded/lock.svg?raw';
import refreshSvg from '@material-symbols/svg-400/rounded/refresh.svg?raw';
import wavingHandSvg from '@material-symbols/svg-400/rounded/waving_hand.svg?raw';
import helpSvg from '@material-symbols/svg-400/rounded/help.svg?raw';
import barChartSvg from '@material-symbols/svg-400/rounded/bar_chart.svg?raw';
import historySvg from '@material-symbols/svg-400/rounded/history.svg?raw';
import locationCitySvg from '@material-symbols/svg-400/rounded/location_city.svg?raw';
import tableViewSvg from '@material-symbols/svg-400/rounded/table_view.svg?raw';
import timerSvg from '@material-symbols/svg-400/rounded/timer.svg?raw';

function pathOf(svg: string): string {
  const m = svg.match(/ d="([^"]+)"/);
  if (!m) throw new Error('SVG de icone sem path');
  return m[1];
}

export const ICONS = {
  remove_road: pathOf(removeRoadSvg),
  lightbulb: pathOf(lightbulbSvg),
  delete: pathOf(deleteSvg),
  accessible: pathOf(accessibleSvg),
  pest_control: pathOf(pestControlSvg),
  error: pathOf(errorSvg),
  inbox: pathOf(inboxSvg),
  manage_search: pathOf(manageSearchSvg),
  task_alt: pathOf(taskAltSvg),
  add: pathOf(addSvg),
  arrow_back: pathOf(arrowBackSvg),
  search: pathOf(searchSvg),
  close: pathOf(closeSvg),
  check: pathOf(checkSvg),
  photo_camera: pathOf(photoCameraSvg),
  image: pathOf(imageSvg),
  my_location: pathOf(myLocationSvg),
  location_on: pathOf(locationOnSvg),
  mic: pathOf(micSvg),
  stop: pathOf(stopSvg),
  content_copy: pathOf(contentCopySvg),
  share: pathOf(shareSvg),
  map: pathOf(mapSvg),
  visibility: pathOf(visibilitySvg),
  thumb_up: pathOf(thumbUpSvg),
  thumb_down: pathOf(thumbDownSvg),
  local_fire_department: pathOf(localFireDepartmentSvg),
  warning: pathOf(warningSvg),
  undo: pathOf(undoSvg),
  logout: pathOf(logoutSvg),
  layers: pathOf(layersSvg),
  thermostat: pathOf(thermostatSvg),
  wifi_off: pathOf(wifiOffSvg),
  cloud_upload: pathOf(cloudUploadSvg),
  schedule: pathOf(scheduleSvg),
  chat: pathOf(chatSvg),
  shield: pathOf(shieldSvg),
  info: pathOf(infoSvg),
  chevron_right: pathOf(chevronRightSvg),
  download_done: pathOf(downloadDoneSvg),
  person: pathOf(personSvg),
  lock: pathOf(lockSvg),
  refresh: pathOf(refreshSvg),
  waving_hand: pathOf(wavingHandSvg),
  help: pathOf(helpSvg),
  bar_chart: pathOf(barChartSvg),
  history: pathOf(historySvg),
  location_city: pathOf(locationCitySvg),
  table_view: pathOf(tableViewSvg),
  timer: pathOf(timerSvg),
} as const;

export type IconName = keyof typeof ICONS;

/** viewBox padrao dos Material Symbols */
export const ICON_VIEWBOX = '0 -960 960 960';

/** SVG em texto para HTML do Leaflet (divIcon). So usa constantes deste modulo. */
export function iconSvg(name: IconName, size = 24): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ICON_VIEWBOX}" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
}
