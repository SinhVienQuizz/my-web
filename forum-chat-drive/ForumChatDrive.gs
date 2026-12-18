// Deploy as a separate Web App. Set FIREBASE_WEB_API_KEY in Script Properties.
function doGet() {
  return jsonResponse_({ ok: true, service: 'PictureChat' });
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    if (payload.action !== 'uploadChatImage') throw new Error('Unsupported action.');
    verifyFirebaseUser_(payload.idToken);
    var types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
    var mime = String(payload.mimeType || '').toLowerCase();
    if (!types[mime]) throw new Error('Only JPEG, PNG, WebP and GIF images are supported.');
    var base64 = String(payload.base64Data || '');
    if (!base64 || base64.length > 11184812) throw new Error('Image exceeds 8 MB.');
    var bytes = Utilities.base64Decode(base64);
    if (bytes.length > 8 * 1024 * 1024 || !matchesImageType_(bytes, mime)) throw new Error('Invalid image.');
    var name = String(payload.fileName || 'image').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
    if (!name.toLowerCase().endsWith(types[mime]) && !(mime === 'image/jpeg' && name.toLowerCase().endsWith('.jpeg'))) name += types[mime];
    var folder = pictureChatFolder_();
    var file = folder.createFile(Utilities.newBlob(bytes, mime, Date.now() + '_' + name));
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (err) {
      file.setTrashed(true);
      throw new Error('Drive sharing is restricted by your account administrator.');
    }
    return jsonResponse_({ ok: true, fileId: file.getId(), viewUrl: file.getUrl() });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

function verifyFirebaseUser_(token) {
  var key = PropertiesService.getScriptProperties().getProperty('FIREBASE_WEB_API_KEY');
  if (!key || !token) throw new Error('Firebase authentication is required.');
  var response = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(key), {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true
  });
  var result = JSON.parse(response.getContentText());
  if (response.getResponseCode() !== 200 || !result.users || !result.users[0] || !result.users[0].emailVerified || result.users[0].disabled) {
    throw new Error('Invalid Firebase user.');
  }
  var project = PropertiesService.getScriptProperties().getProperty('FIREBASE_PROJECT_ID');
  if (!project) throw new Error('Firebase project ID is required.');
  var ban = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(project) + '/databases/(default)/documents/forum_bans/' + encodeURIComponent(result.users[0].localId), {
    headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true
  });
  if (ban.getResponseCode() === 404) return;
  if (ban.getResponseCode() !== 200) throw new Error('Could not verify chat access.');
  var fields = JSON.parse(ban.getContentText()).fields || {};
  var until = fields.until && Number(fields.until.integerValue || fields.until.doubleValue || 0);
  if (!(fields.revoked && fields.revoked.booleanValue === true) && (until === 0 || until > Date.now())) throw new Error('Chat access is suspended.');
}

function matchesImageType_(bytes, mime) {
  var b = bytes.slice(0, 12).map(function(x) { return x & 255; });
  if (mime === 'image/jpeg') return b[0] === 255 && b[1] === 216 && b[2] === 255;
  if (mime === 'image/png') return b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71 && b[4] === 13 && b[5] === 10 && b[6] === 26 && b[7] === 10;
  if (mime === 'image/gif') return b[0] === 71 && b[1] === 73 && b[2] === 70 && b[3] === 56;
  if (mime === 'image/webp') return b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80;
  return false;
}

function pictureChatFolder_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var folders = DriveApp.getFoldersByName('PictureChat');
    return folders.hasNext() ? folders.next() : DriveApp.createFolder('PictureChat');
  } finally { lock.releaseLock(); }
}

function jsonResponse_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
