-- Cinzavyn Live: instant replay for OBS.
--   Hotkey (F8) : plays the last few seconds. Press it again to turn the replay off.
--   Quick double presses count as one, and only one replay can be on screen.
local obs = obslua

local MAIN_SCENE, REPLAY, CLIP, LINEUP = "Scene", "Instant Replay", "Replay Clip", "Lineups"
local TICK = 200

local mode, ticks, started = nil, 0, false          -- nil, "saving", "waiting" or "replay"
local lock_ticks, cooldown, last_press = 0, 8, 0
local rebuild, rebuild_tries, rebuild_wait = false, 0, 0
local lineup_was_on = false
local play_at = 0        -- a goal graphic can ask for the replay to wait a few seconds
local hotkey

local function log(m) obs.script_log(obs.LOG_INFO, m) end

---------------------------------------------------------------- scene helpers
local function set_layer(name, visible)
  local src = obs.obs_get_source_by_name(MAIN_SCENE)
  if src == nil then return false end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(src), name)
  if item ~= nil then obs.obs_sceneitem_set_visible(item, visible) end
  obs.obs_source_release(src)
  if item == nil then log("'" .. name .. "' is missing from '" .. MAIN_SCENE .. "'") end
  return item ~= nil
end

local function layer_on(name)
  local src = obs.obs_get_source_by_name(MAIN_SCENE)
  if src == nil then return false end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(src), name)
  local on = item ~= nil and obs.obs_sceneitem_visible(item)
  obs.obs_source_release(src)
  return on
end

-- notes left by the line-ups script
local function get_note(key)
  local src = obs.obs_get_source_by_name(LINEUP)
  if src == nil then return "" end
  local st = obs.obs_source_get_settings(src)
  local v = obs.obs_data_get_string(st, key)
  if key == "cz_replay" and v ~= "" then obs.obs_data_set_string(st, key, "") end
  obs.obs_data_release(st)
  obs.obs_source_release(src)
  return v
end
local function lineup_on() return layer_on(LINEUP) and get_note("cz_busy") == "lineup" end
local function ms() return obs.os_gettime_ns() / 1000000 end

---------------------------------------------------------------- replay
local function last_replay()
  local out = obs.obs_frontend_get_replay_buffer_output()
  if out == nil then return nil end
  local cd = obs.calldata_create()
  obs.proc_handler_call(obs.obs_output_get_proc_handler(out), "get_last_replay", cd)
  local path = obs.calldata_string(cd, "path")
  obs.calldata_destroy(cd)
  obs.obs_output_release(out)
  return path
end

-- empty the buffer, so the next replay can't contain this replay or the line-ups
local function fresh_buffer()
  if obs.obs_frontend_replay_buffer_active() then
    rebuild, rebuild_tries, rebuild_wait = true, 0, 0
    obs.obs_frontend_replay_buffer_stop()
  end
end

local function finish(seconds)
  mode, started, ticks = nil, false, 0
  set_layer(REPLAY, false)
  lock_ticks = math.floor(seconds * 1000 / TICK)
  fresh_buffer()
  log("Back to live")
end

local function play_replay()
  local path = last_replay()
  local src = obs.obs_get_source_by_name(CLIP)
  if path == nil or path == "" or src == nil then
    if src ~= nil then obs.obs_source_release(src) end
    mode = nil
    log("No replay clip to play")
    return
  end
  local s = obs.obs_data_create()
  obs.obs_data_set_string(s, "local_file", path)
  obs.obs_source_update(src, s)
  obs.obs_data_release(s)
  obs.obs_source_release(src)
  mode, started, ticks = "replay", false, 0
  log("Playing " .. path)
  if not set_layer(REPLAY, true) then mode = nil end
end

local function begin(delay)
  if lineup_on() then log("Ignored: line-ups are on screen") return end
  if lock_ticks > 0 or rebuild then log("Ignored: building up new footage") return end
  if not obs.obs_frontend_replay_buffer_active() then
    log("Replay buffer was off, starting it now")
    obs.obs_frontend_replay_buffer_start()
    return
  end
  mode, ticks, play_at = "saving", 0, ms() + delay
  obs.obs_frontend_replay_buffer_save()
end

local function on_replay(pressed)
  if not pressed then return end
  local now = ms()
  if now - last_press < 700 then return end         -- a double press is one press
  last_press = now
  if mode == "replay" then log("Turned off") finish(2) return end
  if mode == "saving" or mode == "waiting" then log("Cancelled") mode = nil return end
  begin(0)
end

-- tells the app what the replay is doing: "", "saving", "replay" or "wait"
local told = nil
local function tell_app()
  local now = (mode == "waiting" and "saving") or mode or ((lock_ticks > 0 or rebuild) and "wait") or ""
  if now == told then return end
  local src = obs.obs_get_source_by_name(LINEUP)
  if src == nil then return end
  told = now
  local st = obs.obs_source_get_settings(src)
  obs.obs_data_set_string(st, "cz_rstate", now)
  obs.obs_data_release(st)
  obs.obs_source_release(src)
end

local function poll()
  tell_app()
  if lock_ticks > 0 then lock_ticks = lock_ticks - 1 end
  local on = lineup_on()
  if lineup_was_on and not on and mode == nil then fresh_buffer() end
  lineup_was_on = on
  local ask = get_note("cz_replay")
  if ask == "press" then on_replay(true) elseif ask ~= "" and mode == nil then begin(5200) end
  if rebuild and not obs.obs_frontend_replay_buffer_active() then
    if rebuild_tries % 10 == 0 then obs.obs_frontend_replay_buffer_start() end
    rebuild_tries = rebuild_tries + 1
    if rebuild_tries > 100 then rebuild = false log("Replay buffer did not restart") end
  elseif rebuild then
    rebuild_wait = rebuild_wait + 1
    if rebuild_tries > 0 then rebuild = false log("Ready for the next replay")
    elseif rebuild_wait > 50 then rebuild = false log("Replay buffer did not stop, carrying on") end
  end
  if mode == nil then return end
  ticks = ticks + 1
  if mode == "saving" then
    if ticks > 50 then mode = nil log("Replay was not saved in time") end
    return
  end
  if mode == "waiting" then
    if ms() >= play_at then play_replay() end
    return
  end
  local src = obs.obs_get_source_by_name(CLIP)
  if src == nil then finish(cooldown) return end
  local state = obs.obs_source_media_get_state(src)
  obs.obs_source_release(src)
  if state == obs.OBS_MEDIA_STATE_PLAYING then started = true end
  local ended = started and (state == obs.OBS_MEDIA_STATE_ENDED or state == obs.OBS_MEDIA_STATE_STOPPED)
  if ended or (not started and ticks > 25) or ticks > 200 then finish(cooldown) end
end

local function on_event(event)
  if event == obs.OBS_FRONTEND_EVENT_REPLAY_BUFFER_SAVED and mode == "saving" then
    if ms() >= play_at then play_replay() else mode = "waiting" end
  end
end

local function autostart()
  obs.remove_current_callback()
  set_layer(REPLAY, false)
  if not obs.obs_frontend_replay_buffer_active() then obs.obs_frontend_replay_buffer_start() end
end

---------------------------------------------------------------- OBS script hooks
function script_description()
  return "<b>Instant replay</b><br>Press F8 after a goal. Press F8 again to turn it off early.<br>Change the key in Settings &gt; Hotkeys."
end

function script_defaults(s) obs.obs_data_set_default_int(s, "cooldown", 8) end
function script_update(s) cooldown = obs.obs_data_get_int(s, "cooldown") end

function script_properties()
  local p = obs.obs_properties_create()
  obs.obs_properties_add_int_slider(p, "cooldown", "Seconds to wait between replays", 3, 30, 1)
  return p
end

function script_load(s)
  hotkey = obs.obs_hotkey_register_frontend("cinzavyn_instant_replay", "Instant replay on/off", on_replay)
  local keys = obs.obs_data_get_array(s, "instant_replay_hotkey")
  obs.obs_hotkey_load(hotkey, keys)
  obs.obs_data_array_release(keys)
  obs.obs_frontend_add_event_callback(on_event)
  obs.timer_add(poll, TICK)
  obs.timer_add(autostart, 3000)
end

function script_save(s)
  local keys = obs.obs_hotkey_save(hotkey)
  obs.obs_data_set_array(s, "instant_replay_hotkey", keys)
  obs.obs_data_array_release(keys)
end
