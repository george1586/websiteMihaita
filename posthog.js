/* ==========================================================================
   C&I Media: PostHog (heatmaps, click maps, session recordings, story scenes)

   Loaded in the <head> of every page: <script src="posthog.js"></script>
   Add that line to any new page too.

   What it records:
     - page views, clicks and scroll depth (heatmaps / click maps / scroll maps)
     - session recordings. Anything typed into a form is masked, and fields
       marked class="ph-no-capture" are blanked out completely.
     - on story pages (hello-*.html): one "story_scene_viewed" event per scene,
       so you can see which scene each visitor got to and where they stopped.

   It does NOT run:
     - on localhost / 127.0.0.1 or when the file is opened from disk
     - in a browser that opened any page with ?notrack (stays off there until
       a page is opened with ?track). Use it on your own phone and laptop so
       your own visits don't count.
   ========================================================================== */
(function () {
  'use strict';

  // PostHog project 171311 (EU cloud): https://eu.posthog.com/project/171311
  // The project token is public by design: it can only send events, not read them.
  var TOKEN = 'phc_qXLkPzb68QAAvD9UCtWPsuUdeLFB9krx8uLTqAD5dZvn';

  // Region. EU cloud: 'https://eu.posthog.com', US cloud: 'https://us.posthog.com'.
  // If it ever changes, change the three "/relay" routes in vercel.json to match (eu- / us-).
  var UI_HOST = 'https://eu.posthog.com';

  // Data goes through our own domain (see vercel.json), so ad blockers don't drop it.
  var API_HOST = '/relay';

  /* ---------- when not to track ---------- */
  var KEY = 'cim.notrack';
  try {
    var q = location.search;
    if (/[?&]notrack\b/.test(q)) localStorage.setItem(KEY, '1');
    else if (/[?&]track\b/.test(q)) localStorage.removeItem(KEY);
    if (localStorage.getItem(KEY) === '1') return;
  } catch (e) { /* storage blocked: carry on */ }

  if (!/^phc_/.test(TOKEN) || /PASTE/.test(TOKEN)) return;
  if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;

  /* ---------- PostHog loader (official snippet, unchanged) ---------- */
  /* eslint-disable */
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted markUserActivity captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  /* eslint-enable */

  // Always call window.posthog.*: it is a placeholder until PostHog has loaded,
  // then PostHog replaces it with the real library.
  window.posthog.init(TOKEN, {
    api_host: API_HOST,
    ui_host: UI_HOST,
    defaults: '2026-08-30',
    person_profiles: 'always',      // every visitor gets a profile, so you can open one person and see all their visits
    capture_heatmaps: true,         // heatmaps + click maps (scroll maps come from page views / page leaves)
    session_recording: {
      maskAllInputs: true           // PostHog's default, stated here on purpose: typed text never leaves the browser
    }
  });

  /* ---------- story pages: which scene is on screen ---------- */
  // story.js fires "story:scene" on document each time a scene comes on screen.
  // The last scene_viewed event of a visit is the scene the visitor stopped on.
  var page = location.pathname.replace(/^\/+|\.html$/g, '') || 'index';
  var opened = Date.now();
  var furthest = 0;

  document.addEventListener('story:scene', function (e) {
    var d = e.detail || {};
    furthest = Math.max(furthest, d.number);
    window.posthog.capture('story_scene_viewed', {
      story_page: page,                                       // e.g. "hello-daniel"
      scene: (d.number < 10 ? '0' : '') + d.number + (d.id ? ' ' + d.id : ''), // e.g. "03 ideas": sorts in order
      scene_number: d.number,
      scene_id: d.id,
      scene_count: d.total,
      furthest_scene_number: furthest,
      reached_end: furthest === d.total,
      move: d.move,                                           // start, next, back or jump
      seconds_on_page: Math.round((Date.now() - opened) / 1000),
      $set: { last_story_page: page }                         // lets you find "Daniel" under People
    });
  });
})();
