-- Cinzavyn Live: team line-ups for OBS.
--   Hotkey (F7) : shows the line-ups. Press it again to take them off.
-- The editor is a page this script serves to this computer only
-- (http://cinzavyn.localhost:47810). Names and avatars come from Roblox's public API.
local obs = obslua
local ffi = require("ffi")

local MAIN_SCENE, REPLAY, LINEUP = "Scene", "Instant Replay", "Lineups"
local DIR = script_path()
local MATCH = DIR .. "match/"
local API = {
  users = "https://users.roblox.com/v1/users",
  names = "https://users.roblox.com/v1/usernames/users",
  heads = "https://thumbnails.roblox.com/v1/users/avatar-headshot",
  assets = "https://thumbnails.roblox.com/v1/assets",
  looks = "https://avatar.roblox.com/v2/avatar/users/",
  files = "https://apis.roblox.com/asset-delivery-api/v1/assetId/",
}
local TICK = 200
local WINDOWS = ffi.os == "Windows"
local PORT, port = 47810, nil

local showing, ticks, total_ticks, last_press = nil, 0, 0, 0   -- showing: nil, "intro", "lineup", "event" or "closing"
local hotkey

local function log(m) obs.script_log(obs.LOG_INFO, m) end

local function write(path, data)
  local f = io.open(path, "wb")
  if f == nil then return false end
  f:write(data)
  f:close()
  return true
end

local function read(path)
  local f = io.open(path, "rb")
  if f == nil then return nil end
  local t = f:read("*a")
  f:close()
  return t
end

-- text -> JSON string
local function js(s)
  return '"' .. tostring(s or ""):gsub('[%c"\\<]', function(c) return string.format("\\u%04x", c:byte()) end) .. '"'
end

---------------------------------------------------------------- scene
local function item_do(name, fn)
  local src = obs.obs_get_source_by_name(MAIN_SCENE)
  if src == nil then return nil end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(src), name)
  local r = nil
  if item ~= nil then r = fn(item) end
  obs.obs_source_release(src)
  return r
end
local function set_layer(name, on) return item_do(name, function(i) obs.obs_sceneitem_set_visible(i, on) return true end) end
local function layer_on(name) return item_do(name, function(i) return obs.obs_sceneitem_visible(i) end) or false end

-- the page stays loaded all the time, so it can react straight away
local function tell(event, payload, who)
  local src = obs.obs_get_source_by_name(who or LINEUP)
  if src == nil then return false end
  local cd = obs.calldata_create()
  obs.calldata_set_string(cd, "eventName", event)
  obs.calldata_set_string(cd, "jsonString", payload or "{}")
  obs.proc_handler_call(obs.obs_source_get_proc_handler(src), "javascript_event", cd)
  obs.calldata_destroy(cd)
  obs.obs_source_release(src)
  return true
end

-- small notes the replay script reads: what is on screen, and "play a replay now"
local function note(key, value)
  local src = obs.obs_get_source_by_name(LINEUP)
  if src == nil then return end
  local st = obs.obs_source_get_settings(src)
  obs.obs_data_set_string(st, key, value)
  obs.obs_data_release(st)
  obs.obs_source_release(src)
end

local function get_note(key)
  local src = obs.obs_get_source_by_name(LINEUP)
  if src == nil then return "" end
  local st = obs.obs_source_get_settings(src)
  local v = obs.obs_data_get_string(st, key)
  obs.obs_data_release(st)
  obs.obs_source_release(src)
  return v
end

-- the banner along the bottom: off while line-ups or a score, half-time or full-time card are up, and whenever it is switched off on the website
local BANNER, banner_now, score_card, long_exit = "Banner", nil, false, false
local lead_ms, pending = 1000, nil
local function presenting() return showing == "lineup" or showing == "intro" or showing == "pregame" end
local function banner(start)
  -- Match announcements clear the banner but leave the small score visible.
  local blocked = showing == "event" or showing == "closing" or presenting()
  local on = get_note("cz_banner") ~= "off" and not blocked
  if on == banner_now and not start then return end
  if start or banner_now ~= nil then
    if not on then
      pcall(item_do, BANNER, function(i)
        obs.obs_sceneitem_set_transition_duration(i, false, presenting() and 900 or 300)
      end)
    end
    banner_now = on
    set_layer(BANNER, on)
  end
end

-- the small scoreboard in the corner: its own layer, under the replay and the line-ups. It is made the first time it is switched on
local BOARD, covered = "Scoreboard", false
local function cover()
  local now = presenting() or (showing == "closing" and covered) or (showing == "event" and score_card) or false
  if now ~= covered then covered = now tell("czcover", now and (presenting() and '{"on":true,"fade":900}' or '{"on":true}') or '{"on":false}', BOARD) end
end

local function board_layer()
  if set_layer(BOARD, true) then return true end
  local main = obs.obs_get_source_by_name(MAIN_SCENE)
  if main == nil then return false end
  local scene, src = obs.obs_scene_from_source(main), obs.obs_get_source_by_name(BOARD)
  if src == nil then
    local st = obs.obs_data_create()
    obs.obs_data_set_bool(st, "is_local_file", true)
    obs.obs_data_set_string(st, "local_file", DIR .. "score.html")
    obs.obs_data_set_int(st, "width", 1920)
    obs.obs_data_set_int(st, "height", 1080)
    src = obs.obs_source_create("browser_source", BOARD, st, nil)
    obs.obs_data_release(st)
  end
  local item = src ~= nil and obs.obs_scene_add(scene, src) or nil
  if item ~= nil then
    local at = nil
    for _, name in ipairs({ REPLAY, LINEUP }) do
      local other = obs.obs_scene_find_source(scene, name)
      local n = other ~= nil and obs.obs_sceneitem_get_order_position(other)
      if n and (at == nil or n < at) then at = n end
    end
    if at then obs.obs_sceneitem_set_order_position(item, at) end
    obs.obs_sceneitem_set_locked(item, true) -- it is moved on the website, so a stray drag in OBS can't shift it
  end
  if src ~= nil then obs.obs_source_release(src) end
  obs.obs_source_release(main)
  return item ~= nil
end

-- it fades instead of popping in and out
local function banner_fade()
  item_do(BANNER, function(i)
    for _, show in ipairs({ true, false }) do
      local t = obs.obs_source_create_private("fade_transition", "Banner fade", nil)
      obs.obs_sceneitem_set_transition(i, show, t)
      obs.obs_sceneitem_set_transition_duration(i, show, 300)
      obs.obs_source_release(t)
    end
    return true
  end)
end

-- Start the presentation clock only after the existing graphics have faded.
local function queue_presentation(event, payload)
  banner()
  cover()
  pending = { event = event, payload = payload, due = obs.os_gettime_ns() + lead_ms * 1000000 }
end
local function start_pending()
  if pending and obs.os_gettime_ns() >= pending.due then
    local shot = pending
    pending = nil
    if presenting() then tell(shot.event, shot.payload) end
  end
end

local function hide()
  if showing == nil or showing == "closing" then return end
  log(showing == "lineup" and "Line-ups off" or "Graphic off")
  -- let the page fade to nothing first, so no old picture is left behind
  pending = nil
  tell("czhide")
  showing, ticks, total_ticks = "closing", 0, long_exit and 7 or 2 -- the group tables have their own way out
end

local function put_on(kind, secs)
  total_ticks = math.ceil(math.min(secs, 300) * 1000 / TICK)
  if not set_layer(LINEUP, true) then return "The Lineups source is missing from the scene called Scene." end
  showing, ticks, long_exit = kind, 0, false
  note("cz_busy", (kind == "intro" or kind == "pregame") and "lineup" or kind)
end

-- returns nil when shown, or the reason it can't be
local function show()
  if layer_on(REPLAY) then return "A replay is on screen right now." end
  local t = read(MATCH .. "data.js")
  local secs = t and tonumber(t:match("^window%.MATCH_SECS=([%d%.]+);"))
  if secs == nil or secs <= 0 then return "Add some players first." end
  local why = put_on("lineup", secs)
  if why then return why end
  queue_presentation("czshow")
  log("Line-ups on")
end

local function on_hotkey(pressed)
  if not pressed then return end
  local now = obs.os_gettime_ns() / 1000000
  if now - last_press < 500 then return end
  last_press = now
  if presenting() or showing == "event" then hide() return end
  local why = show()
  if why then log(why) end
end

---------------------------------------------------------------- Roblox lookups
ffi.cdef [[
typedef struct { uint32_t cb; char *a, *b, *c; uint32_t d[7]; uint32_t flags; uint16_t show, e; void *f, *i, *o, *r; } CZ_STARTUP;
typedef struct { void *process, *thread; uint32_t pid, tid; } CZ_PROC;
]]
if WINDOWS then
  ffi.cdef [[
  int CreateProcessA(const char *app, char *cmd, void *pa, void *ta, int inherit, uint32_t flags, void *env, const char *dir, CZ_STARTUP *si, CZ_PROC *pi);
  int CloseHandle(void *h);
  void *ShellExecuteA(void *hwnd, const char *op, const char *file, const char *params, const char *dir, int show);
  ]]
end

-- starts a program without a window and without waiting for it
local function run(cmd)
  if not WINDOWS then os.execute(cmd .. " &") return true end
  local si, pi = ffi.new("CZ_STARTUP"), ffi.new("CZ_PROC")
  si.cb = ffi.sizeof("CZ_STARTUP")
  local buf = ffi.new("char[?]", #cmd + 1, cmd)
  if ffi.C.CreateProcessA(nil, buf, nil, nil, 0, 0x08000000, nil, nil, si, pi) == 0 then return false end
  ffi.C.CloseHandle(pi.process)
  ffi.C.CloseHandle(pi.thread)
  return true
end

local function curl(lines)
  write(MATCH .. "request.txt", table.concat(lines, "\n") .. "\n")
  return run('curl -s -L -m 25 -K "' .. MATCH .. 'request.txt"')
end

local function json(path)
  local t = read(path)
  if t == nil or t == "" then return nil end
  return obs.obs_data_create_from_json(t)
end

-- calls fn for every entry in "data"; false when Roblox sent an error instead
local function rows(d, fn)
  local a = obs.obs_data_get_array(d, "data")
  if a == nil then return false end
  for i = 0, obs.obs_data_array_count(a) - 1 do
    local it = obs.obs_data_array_item(a, i)
    fn(it)
    obs.obs_data_release(it)
  end
  obs.obs_data_array_release(a)
  return true
end

local function idstr(d, key) return string.format("%.0f", obs.obs_data_get_int(d, key)) end

-- cache[who] = { state = "wait" | "ok" | "missing" | "error", id, user, name, img }
local cache, queue, job = {}, {}, nil
local clothes, clothes_queue = {}, {}
-- 3D files of heads, hair and hats. Roblox only hands these out with a key the owner of
-- this PC made for themselves. It is kept in this folder and only ever sent to apis.roblox.com.
local assets, asset_queue, key_problem = {}, {}, nil
local KEYFILE = DIR .. "roblox-key.txt"
local WORN = { [2] = true, [8] = true, [17] = true, [18] = true, [41] = true, [42] = true, [43] = true, [44] = true, [45] = true, [46] = true, [47] = true, [79] = true }
-- the last "download" is a copy of a small local file: once it is there, everything before it has finished
local DONE = MATCH .. "done.txt"
local function finished_marker() return { 'url = "file:///' .. (DIR .. "theme.css"):gsub("^/", ""):gsub(" ", "%%20") .. '"', 'output = "' .. DONE .. '"' } end

local function go(step) job.step, job.ticks, job.sent = step, 0, false end
local function each(fn) for _, p in ipairs(job.list) do fn(p) end end

local function post(url, body, out)
  os.remove(out)
  write(MATCH .. "body.json", body)
  return curl({ 'url = "' .. url .. '"', 'header = "Content-Type: application/json"',
    'data-binary = "@' .. MATCH .. 'body.json"', 'output = "' .. out .. '"' })
end

local function job_done(failed)
  each(function(p)
    if p.found then p.state = "ok" elseif failed then p.state = "error" else p.state = "missing" end
  end)
  local missed = 0
  each(function(p) if not p.found then missed = missed + 1 end end)
  if failed and missed > 0 then log("Roblox lookup: " .. missed .. " of " .. #job.list .. " not found at: " .. job.step) end
  job = nil
end

local function unique(test)
  local out, seen = {}, {}
  each(function(p) if p.id and test(p) and not seen[p.id] then seen[p.id] = true out[#out + 1] = p.id end end)
  return out
end

local CDN = "^https://%w+%.rbxcdn%.com/[%w%-%._/%%]+$"

local steps = {
  names = { -- usernames -> ids
    start = function()
      local want = {}
      each(function(p) if p.id == nil then want[#want + 1] = js(p.user) end end)
      if #want == 0 then go("users") return end
      return post(API.names, '{"usernames":[' .. table.concat(want, ",") .. '],"excludeBannedUsers":false}', MATCH .. "names.json")
    end,
    check = function()
      local d = json(MATCH .. "names.json")
      if d == nil then return end
      local ok = rows(d, function(it)
        local asked = obs.obs_data_get_string(it, "requestedUsername"):lower()
        each(function(p) if p.id == nil and p.user:lower() == asked then p.id = idstr(it, "id") end end)
      end)
      obs.obs_data_release(d)
      if ok then go("users") else job_done(true) end
    end,
  },
  users = { -- ids -> names
    start = function()
      local ids = unique(function() return true end)
      if #ids == 0 then job_done() return end
      return post(API.users, '{"userIds":[' .. table.concat(ids, ",") .. '],"excludeBannedUsers":false}', MATCH .. "users.json")
    end,
    check = function()
      local d = json(MATCH .. "users.json")
      if d == nil then return end
      local ok = rows(d, function(it)
        local id = idstr(it, "id")
        each(function(p)
          if p.id == id then
            p.found, p.user, p.name = true, obs.obs_data_get_string(it, "name"), obs.obs_data_get_string(it, "displayName")
          end
        end)
      end)
      obs.obs_data_release(d)
      if ok then go("heads") else job_done(true) end
    end,
  },
  heads = { -- ids -> head pictures; Roblox sometimes needs a moment to draw one
    start = function()
      local ids = unique(function(p) return p.found end)
      if #ids == 0 then job_done() return end
      job.ids = ids
      os.remove(MATCH .. "heads.json")
      return curl({ 'url = "' .. API.heads .. "?userIds=" .. table.concat(ids, ",") .. '&size=720x720&format=Png&isCircular=false"',
        'output = "' .. MATCH .. 'heads.json"' })
    end,
    check = function()
      local d = json(MATCH .. "heads.json")
      if d == nil then return end
      local pending = false
      rows(d, function(it)
        local state, url, id = obs.obs_data_get_string(it, "state"), obs.obs_data_get_string(it, "imageUrl"), idstr(it, "targetId")
        if state == "Completed" and url:match(CDN) then each(function(p) if p.id == id then p.head = url end end)
        elseif state == "Pending" then pending = true end
      end)
      obs.obs_data_release(d)
      if pending and job.retry < 5 then
        job.retry, job.wait = job.retry + 1, 8
        go("heads")
      else go("looks") end
    end,
  },
  looks = { -- ids -> skin colours and what they are wearing
    start = function()
      local lines = {}
      for _, id in ipairs(job.ids) do
        os.remove(MATCH .. "players/" .. id .. ".json")
        lines[#lines + 1] = 'url = "' .. API.looks .. id .. '/avatar"'
        lines[#lines + 1] = 'output = "' .. MATCH .. "players/" .. id .. '.json"'
      end
      return curl(lines)
    end,
    check = function()
      local left = 0
      for _, id in ipairs(job.ids) do
        local d = json(MATCH .. "players/" .. id .. ".json")
        if d == nil then left = left + 1 else
          local skin, parts = obs.obs_data_get_obj(d, "bodyColor3s"), {}
          if skin ~= nil then
            for _, k in ipairs({ "head", "torso", "rightArm", "leftArm", "rightLeg", "leftLeg" }) do
              local c = obs.obs_data_get_string(skin, k .. "Color3")
              if c:match("^%x%x%x%x%x%x$") then parts[#parts + 1] = js(k) .. ":" .. js("#" .. c) end
            end
            obs.obs_data_release(skin)
          end
          local wear = {}
          local a = obs.obs_data_get_array(d, "assets")
          if a ~= nil then
            for i = 0, obs.obs_data_array_count(a) - 1 do
              local it = obs.obs_data_array_item(a, i)
              local ty = obs.obs_data_get_obj(it, "assetType")
              if ty ~= nil then
                local n = obs.obs_data_get_int(ty, "id")
                if WORN[n] then wear[#wear + 1] = "[" .. idstr(it, "id") .. "," .. n .. "]" end
                if n == 11 then wear.shirt = idstr(it, "id") elseif n == 12 then wear.pants = idstr(it, "id") end
                obs.obs_data_release(ty)
              end
              obs.obs_data_release(it)
            end
            obs.obs_data_array_release(a)
          end
          obs.obs_data_release(d)
          each(function(p) if p.id == id then p.skin, p.shirt, p.pants, p.items = "{" .. table.concat(parts, ",") .. "}", wear.shirt, wear.pants, "[" .. table.concat(wear, ",") .. "]" end end)
        end
      end
      if left == 0 or job.ticks > 50 then job_done() end -- colours are nice to have, don't wait forever
    end,
  },
  clothes = { -- shirt and pants ids -> shop pictures
    start = function()
      local ids = {}
      each(function(p) ids[#ids + 1] = p.id end)
      os.remove(MATCH .. "clothes.json")
      return curl({ 'url = "' .. API.assets .. "?assetIds=" .. table.concat(ids, ",") .. '&size=700x700&format=Png"',
        'output = "' .. MATCH .. 'clothes.json"' })
    end,
    check = function()
      local d = json(MATCH .. "clothes.json")
      if d == nil then return end
      local pending = false
      local ok = rows(d, function(it)
        local state, url, id = obs.obs_data_get_string(it, "state"), obs.obs_data_get_string(it, "imageUrl"), idstr(it, "targetId")
        each(function(p) if p.id == id then
          if state == "Completed" and url:match(CDN) then
            p.found, p.url, p.kind = true, url, url:match("/Shirt/") and "shirt" or url:match("/Pants/") and "pants" or "other"
          elseif state == "Pending" then pending = true end
        end end)
      end)
      obs.obs_data_release(d)
      if pending and job.retry < 5 then
        job.retry, job.wait = job.retry + 1, 8
        go("clothes")
      else job_done(not ok) end
    end,
  },
}

steps.links = { -- 3D file ids -> where to download them
  long = true,
  start = function()
    local key = read(KEYFILE)
    if key == nil then job_done(true) return end
    os.remove(DONE)
    local lines = { 'header = "x-api-key: ' .. key .. '"' }
    each(function(p)
      os.remove(MATCH .. "assets/" .. p.id .. ".json")
      lines[#lines + 1] = 'url = "' .. API.files .. p.id .. '"'
      lines[#lines + 1] = 'output = "' .. MATCH .. "assets/" .. p.id .. '.json"'
    end)
    for _, l in ipairs(finished_marker()) do lines[#lines + 1] = l end
    return curl(lines)
  end,
  check = function()
    if read(DONE) == nil then
      local all = true
      each(function(p) local d = json(MATCH .. "assets/" .. p.id .. ".json") if d then obs.obs_data_release(d) else all = false end end)
      if not all then return end
    end
    os.remove(MATCH .. "request.txt") -- it had the key in it
    local good, said = 0, nil
    each(function(p)
      local path = MATCH .. "assets/" .. p.id .. ".json"
      local d = json(path)
      local url = d and obs.obs_data_get_string(d, "location") or ""
      if d then obs.obs_data_release(d) end
      if url:match("^https://[%w%-%.]+%.rbxcdn%.com/") or url:match("^https://[%w%-%.]+%.roblox%.com/") then p.url, good = url:gsub('"', ""), good + 1
      else said = said or (read(path) or "no answer"):sub(1, 200) end
      os.remove(path)
    end)
    if said then log("Roblox didn't give a 3D file: " .. said) end
    if good > 0 then key_problem = nil go("files") return end
    local low = (said or ""):lower()
    if low:find("api key") or low:find("api%-key") or low:find("scope") or low:find("unauthorized") or low:find("permission") or low:find("authentication") then
      key_problem = "Roblox didn't accept the key. Check that it has the legacy-asset permission."
    end
    job_done(true)
  end,
}
steps.files = { -- the files themselves; the key is not sent here
  long = true,
  start = function()
    os.remove(DONE)
    local lines = { "fail" }
    each(function(p) if p.url then
      os.remove(MATCH .. "assets/" .. p.id .. ".part")
      lines[#lines + 1] = 'url = "' .. p.url .. '"'
      lines[#lines + 1] = 'output = "' .. MATCH .. "assets/" .. p.id .. '.part"'
    end end)
    for _, l in ipairs(finished_marker()) do lines[#lines + 1] = l end
    return curl(lines)
  end,
  check = function()
    if read(DONE) == nil then
      -- no marker after 20 seconds: carry on once every file is there
      local all = job.ticks > 100
      each(function(p) if p.url and all then local f = io.open(MATCH .. "assets/" .. p.id .. ".part", "rb") if f then f:close() else all = false end end end)
      if not all then return end
    end
    each(function(p)
      local part, path = MATCH .. "assets/" .. p.id .. ".part", MATCH .. "assets/" .. p.id
      os.remove(path)
      if p.url and os.rename(part, path) then p.found = true end
    end)
    job_done(true)
  end,
}

local function poll_job()
  if job == nil then
    local q = #queue > 0 and queue or #clothes_queue > 0 and clothes_queue or asset_queue
    if #q == 0 then return end
    job = { list = {}, retry = 0, wait = 0 }
    while #q > 0 and #job.list < (q == asset_queue and 12 or 50) do job.list[#job.list + 1] = table.remove(q, 1) end
    go(q == queue and "names" or q == clothes_queue and "clothes" or "links")
  end
  if job.wait > 0 then job.wait = job.wait - 1 return end
  local s = steps[job.step]
  if not job.sent then
    job.sent = true
    if s.start() == false then job_done(true) end
    return
  end
  job.ticks = job.ticks + 1
  if job.ticks > (s.long and 450 or 140) then
    -- names are enough to carry on without pictures
    job_done(s.long or job.step == "names" or job.step == "users" or job.step == "clothes")
    return
  end
  s.check()
end

local function lookup(who, fresh)
  who = who:gsub("^@", "")
  if not who:match("^[%w_]+$") or #who > 25 then return { state = "missing" } end
  local key = who:lower()
  local p = cache[key]
  if p == nil or p.state == "error" or (fresh and p.state ~= "wait") then
    p = { state = "wait" }
    if who:match("^%d+$") then p.id = who else p.user = who end
    cache[key] = p
    queue[#queue + 1] = p
  end
  return p
end

local function garment(id)
  if not id:match("^%d+$") or #id > 18 then return { state = "missing" } end
  local p = clothes[id]
  if p == nil or p.state == "error" then
    p = { state = "wait", id = id }
    clothes[id] = p
    clothes_queue[#clothes_queue + 1] = p
  end
  return p
end

local function asset(id)
  local p = assets[id]
  if p and p.state ~= "error" then return p end
  local f = io.open(MATCH .. "assets/" .. id, "rb")
  if f then f:close() assets[id] = { state = "ok" } return assets[id] end
  if p and p.tries >= 2 then return p end
  p = { state = "wait", id = id, tries = (p and p.tries or 0) + 1 }
  assets[id] = p
  asset_queue[#asset_queue + 1] = p
  return p
end

---------------------------------------------------------------- editor page server
-- A tiny web server on 127.0.0.1. Only this computer can reach it, and changes are
-- only accepted from the editor page itself (other websites can't send the header).
local NICE = "cinzavyn.localhost" -- every browser sends names ending in .localhost to this computer, never to the internet
local net, listener, listener6, clients = nil, nil, nil, {}
if WINDOWS then
  ffi.cdef [[
  typedef uintptr_t CZ_SOCK;
  int WSAStartup(uint16_t v, void *data);
  int ioctlsocket(CZ_SOCK s, long cmd, unsigned long *arg);
  int closesocket(CZ_SOCK s);
  int WSAGetLastError(void);
  ]]
else
  ffi.cdef [[
  typedef int CZ_SOCK;
  int fcntl(int fd, int cmd, ...);
  int close(int fd);
  ]]
end
ffi.cdef [[
typedef struct { uint16_t family, port; uint32_t addr; char zero[8]; } CZ_ADDR;
typedef struct { uint16_t family, port; uint32_t flow; uint8_t addr[16]; uint32_t scope; } CZ_ADDR6;
CZ_SOCK socket(int af, int type, int proto);
int bind(CZ_SOCK s, const CZ_ADDR *a, int len);
int listen(CZ_SOCK s, int n);
CZ_SOCK accept(CZ_SOCK s, void *a, int *len);
int setsockopt(CZ_SOCK s, int level, int name, const char *val, int len);
]]
if WINDOWS then
  ffi.cdef [[
  int recv(CZ_SOCK s, char *buf, int len, int flags);
  int send(CZ_SOCK s, const char *buf, int len, int flags);
  ]]
else
  ffi.cdef [[
  ssize_t recv(int s, char *buf, size_t len, int flags);
  ssize_t send(int s, const char *buf, size_t len, int flags);
  ]]
end
local BAD = WINDOWS and ffi.cast("CZ_SOCK", -1) or -1
local ONE = ffi.new("int[1]", 1)
local NOSIGNAL = WINDOWS and 0 or 0x4000
local rbuf = ffi.new("char[65536]")

local function sock_close(s) if WINDOWS then net.closesocket(s) else net.close(s) end end
local function nonblock(s)
  if WINDOWS then net.ioctlsocket(s, -2147195266, ffi.new("unsigned long[1]", 1)) -- FIONBIO
  else net.fcntl(s, 4, ffi.new("int", 2048)) end
end

local function serve_start()
  net = WINDOWS and ffi.load("ws2_32") or ffi.C
  if WINDOWS then net.WSAStartup(0x0202, ffi.new("char[512]")) end
  for p = PORT, PORT + 9 do
    local s = net.socket(2, 1, 0)
    if s == BAD then return end
    if not WINDOWS then net.setsockopt(s, 1, 2, ffi.cast("const char*", ONE), 4) end
    -- room for a whole picture, so a transfer never has to pause half way (accepted connections get the same)
    local big = ffi.new("int[1]", 1048576)
    net.setsockopt(s, WINDOWS and 0xFFFF or 1, WINDOWS and 0x1002 or 8, ffi.cast("const char*", big), 4)
    net.setsockopt(s, WINDOWS and 0xFFFF or 1, WINDOWS and 0x1001 or 7, ffi.cast("const char*", big), 4)
    local a = ffi.new("CZ_ADDR")
    a.family, a.port, a.addr = 2, math.floor(p / 256) + (p % 256) * 256, 0x0100007F
    if net.bind(s, a, 16) == 0 and net.listen(s, 16) == 0 then
      nonblock(s)
      listener, port = s, p
      -- the same door for browsers that try the newer kind of address (::1) first; also this computer only
      pcall(function()
        local s6 = net.socket(WINDOWS and 23 or 10, 1, 0)
        if s6 ~= BAD then
          if not WINDOWS then net.setsockopt(s6, 1, 2, ffi.cast("const char*", ONE), 4) end
          local a6 = ffi.new("CZ_ADDR6")
          a6.family, a6.port, a6.addr[15] = WINDOWS and 23 or 10, a.port, 1
          if net.bind(s6, ffi.cast("const CZ_ADDR*", a6), 28) == 0 and net.listen(s6, 16) == 0 then nonblock(s6) listener6 = s6 else sock_close(s6) end
        end
      end)
      log("Line-up editor ready at http://" .. NICE .. ":" .. p)
      return
    end
    sock_close(s)
  end
  log("Could not start the line-up editor: ports are in use")
end

local TYPES = { html = "text/html; charset=utf-8", css = "text/css", js = "text/javascript", png = "image/png",
  jpg = "image/jpeg", jpeg = "image/jpeg", webp = "image/webp", woff2 = "font/woff2", json = "application/json",
  webmanifest = "application/manifest+json", svg = "image/svg+xml" }

local function reply(code, kind, body)
  return "HTTP/1.1 " .. code .. " OK\r\nContent-Type: " .. (TYPES[kind] or "application/octet-stream")
    .. "\r\nContent-Length: " .. #body .. "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: keep-alive\r\n\r\n" .. body
end
local function send_json(s) return reply(200, "json", s) end

local FILES = { ["/stats.js"] = true, ["/stats.css"] = true, ["/intro.js"] = true, ["/intro-editor.js"] = true, ["/intro.css"] = true, ["/theme.css"] = true, ["/kit.js"] = true, ["/kit-data1.js"] = true, ["/kit-data2.js"] = true, ["/kit-data3.js"] = true, ["/three.js"] = true, ["/flags.js"] = true, ["/poses.js"] = true, ["/avatar.js"] = true, ["/teams.js"] = true, ["/art.js"] = true, ["/face.png"] = true, ["/groups.js"] = true, ["/gtab.js"] = true, ["/stab.js"] = true, ["/board-parts.png"] = true, ["/score-parts.png"] = true, ["/score.html"] = true, ["/match/score.js"] = true, ["/replay-parts.png"] = true, ["/banner.png"] = true, ["/draco.js"] = true, ["/fzstd.js"] = true, ["/show.html"] = true,
  ["/match/data.js"] = true, ["/sw.js"] = true, ["/icon-192.png"] = true, ["/icon-512.png"] = true, ["/icon-mask.png"] = true }

local function file(path)
  -- only these exact places can be read, never "..", so nothing else on the PC is exposed
  local ok = FILES[path] or path:match("^/fonts/%a%a%-%d+%.woff2$") or path:match("^/match/players/[%w%-]+%.png$") or path:match("^/match/players/[%w%-]+%.webp$") or path:match("^/match/assets/%d+$") or path:match("^/teams/Q%d+%.json$") or path:match("^/banners/[%w%-]+%.png$") or path:match("^/crests/[%w%-]+%.png$") or path:match("^/skins/[%w%-]+%.png$") or path:match("^/boards/[%w%-]+%.png$")
    or path:match("^/match/%a+%-badge%.%a+$")
  local data = ok and read(DIR .. path:sub(2))
  if data and path:sub(1, 8) == "/crests/" and not data:find("IEND", -12, true) then data = nil end -- still downloading
  if not data then return reply(404, "json", "{}") end
  return reply(200, path:match("%.(%w+)$"), data)
end

local cz_update -- filled in further down
local LNF, crests_at = "https://lnfoficial.com.br/media/", 0
local function handle(method, path, query, head, body)
  local host = head:match("\r\n[Hh]ost: *([^\r]+)")
  if host ~= NICE .. ":" .. port and host ~= "127.0.0.1:" .. port and host ~= "localhost:" .. port then return reply(403, "json", "{}") end
  if method == "GET" then
    if path == "/" then return reply(200, "html", read(DIR .. "panel.html") or "panel.html is missing") end
    if path == "/state" then return send_json(read(MATCH .. "match.json") or "{}") end
    if path == "/status" then return send_json('{"on":' .. js(showing ~= "closing" and showing or "") .. ',"replay":' .. js(get_note("cz_rstate")) .. ',"v":3,"build":' .. cz_update().build .. ',"update":' .. tostring(cz_update().staged) .. ',"banner":' .. tostring(get_note("cz_banner") ~= "off") .. "}") end
    if path == "/lookup" then
      local p = lookup(query:match("who=([^&]*)") or "", query:find("fresh=1", 1, true) ~= nil)
      return send_json('{"state":' .. js(p.state) .. ',"id":' .. js(p.id) .. ',"user":' .. js(p.user) .. ',"name":' .. js(p.name) .. ',"head":' .. js(p.head)
        .. ',"skin":' .. (p.skin or "{}") .. ',"shirt":' .. js(p.shirt) .. ',"pants":' .. js(p.pants) .. ',"items":' .. (p.items or "[]") .. "}")
    end
    if path == "/key" then return send_json('{"on":' .. tostring(read(KEYFILE) ~= nil) .. ',"problem":' .. js(key_problem) .. "}") end -- never the key itself
    if path == "/asset" then
      local id = query:match("^id=(%d+)$")
      if id == nil or #id > 18 or read(KEYFILE) == nil then return send_json('{"state":"error"}') end
      return send_json('{"state":' .. js(asset(id).state) .. ',"problem":' .. js(key_problem) .. "}")
    end
    if path == "/clothes" then
      local p = garment(query:match("id=(%d+)") or "")
      return send_json('{"state":' .. js(p.state) .. ',"kind":' .. js(p.kind) .. ',"url":' .. js(p.url) .. "}")
    end
    return file(path)
  end
  if method ~= "POST" or not head:lower():find("\r\nx%-cinzavyn: 1\r\n") then return reply(403, "json", "{}") end
  if path == "/state" then
    -- body: the editor's saved state, a line break, then what the line-up page needs
    local state, secs, show_data = body:match("^([^\n]*)\n([%d%.]+)\n(.*)$")
    if state == nil then return reply(400, "json", "{}") end
    for _, part in ipairs({ state, show_data }) do
      local d = obs.obs_data_create_from_json(part)
      if d == nil then return reply(400, "json", "{}") end
      obs.obs_data_release(d)
    end
    local ok = write(MATCH .. "match.json", state) and write(MATCH .. "data.js", "window.MATCH_SECS=" .. secs .. ";window.MATCH=" .. show_data .. ";\n")
    tell("czdata") -- the page gets the new line-ups ready in advance
    return ok and send_json("{}") or reply(500, "json", "{}")
elseif path == "/pregame" or path == "/pregame-off" then
    local why
    if path == "/pregame-off" then
      if showing == "pregame" then hide() end
    elseif layer_on(REPLAY) then why = "A replay is on screen right now."
    elseif showing and showing ~= "pregame" then why = "Take the current graphic off first."
    else
      local data = #body <= 4096 and obs.obs_data_create_from_json(body)
      if not data then return reply(400, "json", "{}") end
      obs.obs_data_release(data)
      if showing == "pregame" then
        if pending then pending.payload = body else tell("czpregame", body) end
      else
        why = put_on("pregame", 1)
        if not why then queue_presentation("czpregame", body) end
      end
    end
    return send_json('{"on":' .. js(showing ~= "closing" and showing or "") .. ',"why":' .. js(why) .. "}")
  elseif showing == "pregame" and (path == "/show" or path == "/intro" or path == "/event" or path == "/replay") then
    return send_json('{"on":"pregame","why":"Take pre-game off first."}')
  elseif path == "/crew" then
    -- A solo presentation never replaces the full lineup snapshot.
    local why = nil
    if layer_on(REPLAY) then why = "A replay is on screen right now."
    elseif showing ~= nil then why = "Take the current graphic off first."
    else
      local duration, payload = body:match("^([%d%.]+)\n(.*)$")
      local secs = tonumber(duration)
      local data = secs and secs >= 3 and secs <= 300 and obs.obs_data_create_from_json(payload)
      if not data then return reply(400, "json", "{}") end
      local key = obs.obs_data_get_string(data, "key")
      obs.obs_data_release(data)
      if key ~= "media" and key ~= "refs" then return reply(400, "json", "{}") end
      why = put_on("lineup", secs)
      if not why then queue_presentation("czcrew", payload) end
    end
    return send_json('{"on":' .. js(showing ~= "closing" and showing or "") .. ',"why":' .. js(why) .. "}")

  elseif path == "/intro" or path == "/intro-off" then
    -- A separate snapshot keeps the regular line-up settings and duration intact.
    local why = nil
    if path == "/intro-off" then
      if showing == "intro" then hide() end
    elseif layer_on(REPLAY) then why = "A replay is on screen right now."
    elseif showing == "lineup" or showing == "event" then why = "Take the current graphic off first."
    elseif showing ~= "intro" then
      local duration, payload = body:match("^([%d%.]+)\n(.*)$")
      local secs = tonumber(duration)
      local data = secs and secs >= 2.5 and secs <= 37 and obs.obs_data_create_from_json(payload)
      if not data then return reply(400, "json", "{}") end
      obs.obs_data_release(data)
      why = put_on("intro", secs)
      if not why then queue_presentation("czintro", payload) end
    end
    return send_json('{"on":' .. js(showing ~= "closing" and showing or "") .. ',"why":' .. js(why) .. "}")
  elseif path == "/crew" then -- the referees or the media on their own, like a short line-up
    local why = nil
    if layer_on(REPLAY) then why = "A replay is on screen right now."
    elseif showing == "intro" then why = "Stop the intro first."
    elseif showing ~= nil and showing ~= "closing" then why = "Take the current graphic off first."
    else
      local duration, payload = body:match("^([%d%.]+)\n(.*)$")
      local secs = tonumber(duration)
      local data = secs and secs >= 1 and secs <= 180 and obs.obs_data_create_from_json(payload)
      if not data then return reply(400, "json", "{}") end
      obs.obs_data_release(data)
      why = put_on("lineup", secs)
      if not why then tell("czcrew", payload) end
    end
    return send_json('{"on":' .. js(showing ~= "closing" and showing or "") .. ',"why":' .. js(why) .. "}")
  elseif showing == "intro" and (path == "/show" or path == "/event") then
    return send_json('{"on":"intro","why":"Stop the intro first."}')
  elseif path == "/show" then
    local why = nil
    if showing ~= "lineup" then why = show() end
    return send_json('{"on":' .. js(showing) .. ',"why":' .. js(why) .. "}")
  elseif path == "/hide" then
    hide()
    return send_json('{"on":""}')
  elseif path == "/score" then -- everything the small scoreboard shows
    local d = obs.obs_data_create_from_json(body)
    if d == nil then return reply(400, "json", "{}") end
    local on = obs.obs_data_get_bool(d, "on")
    obs.obs_data_release(d)
    if not write(MATCH .. "score.js", "window.SCORE=" .. body .. ";\n") then return reply(500, "json", "{}") end
    if on and not board_layer() then return send_json('{"why":"The scene called Scene is missing in OBS."}') end
    tell("czscore", body, BOARD)
    return send_json("{}")
  elseif path == "/bannershow" then
    note("cz_banner", query == "on=0" and "off" or "")
    banner()
    return send_json('{"banner":' .. tostring(get_note("cz_banner") ~= "off") .. "}")
  elseif path == "/replay" then -- the same as pressing the replay key
    note("cz_replay", "press")
    return send_json("{}")
  elseif path == "/event" then
    -- goal, card, sub and score graphics: seconds, a line break, then what to show
    local secs, ev = body:match("^([%d%.]+)\n(.*)$")
    local d = secs and obs.obs_data_create_from_json(ev)
    if d == nil then return reply(400, "json", "{}") end
    obs.obs_data_release(d)
    if showing == "lineup" then return send_json('{"on":"lineup","why":"Take the line-ups off first."}') end
    local why = put_on("event", tonumber(secs))
    if why == nil then
      local e = obs.obs_data_create_from_json(ev)
      local kind = obs.obs_data_get_string(e, "type")
      long_exit = kind == "group"
      score_card = kind == "score" or kind == "group" -- these cover the middle or all of the screen
      obs.obs_data_release(e)
      banner()
      cover()
      tell("czevent", ev)
      if query:find("replay=1", 1, true) then note("cz_replay", "now") end
    end
    return send_json('{"on":' .. js(showing) .. ',"why":' .. js(why) .. "}")
  elseif path == "/teams" then -- a country's club list, kept so it only has to be fetched once
    local c = query:match("^c=(Q%d+)$")
    if c == nil or body:sub(1, 1) ~= "[" then return reply(400, "json", "{}") end
    return write(DIR .. "teams/" .. c .. ".json", body) and send_json("{}") or reply(500, "json", "{}")
  elseif path == "/crest" then -- a team the user added (an empty picture deletes it)
    local name = query:match("^name=(my%-%w+)$")
    if name == nil or #name > 40 then return reply(400, "json", "{}") end
    if #body == 0 then os.remove(DIR .. "crests/" .. name .. ".png") return send_json("{}") end
    if body:sub(2, 4) ~= "PNG" then return reply(400, "json", "{}") end
    return write(DIR .. "crests/" .. name .. ".png", body) and send_json("{}") or reply(500, "json", "{}")
  elseif path == "/crests" then -- fetch futsal club logos from the league's own site, once. Only that site, only its pictures
    local lines, now = {}, os.time()
    for name, from in body:gmatch("([%w%-]+) ([%w%-/]+)\n") do
      local have = read(DIR .. "crests/" .. name .. ".png")
      if name:match("^lnf%-") and from:match("^%d%d%d%d/%d%d/[%w%-]+$") and #lines < 160 and not (have and have:find("IEND", -12, true)) then
        lines[#lines + 1] = 'url = "' .. LNF .. from .. '-768x768.png"'
        lines[#lines + 1] = 'output = "' .. DIR .. "crests/" .. name .. '.png"'
      end
    end
    if #lines > 0 and now - crests_at > 40 then
      crests_at = now
      lines[#lines + 1] = 'user-agent = "cinzavynNetwork/1.0 (personal stream overlay)"'
      write(DIR .. "crests/request.txt", table.concat(lines, "\n") .. "\n")
      run('curl -s -f -L -m 25 -K "' .. DIR .. 'crests/request.txt"')
    end
    return send_json('{"missing":' .. math.floor(#lines / 2) .. "}")
  elseif path == "/banner" or path == "/skin" or path == "/board" then -- save a banner, replay or full time board (an empty one deletes it)
    local dir = path == "/skin" and "skins/" or path == "/board" and "boards/" or "banners/"
    local name = query:match("^name=([%w%-]+)$")
    if name == nil or #name > 40 or name == "original" then return reply(400, "json", "{}") end
    if #body == 0 then os.remove(DIR .. dir .. name .. ".png") return send_json("{}") end
    if body:sub(2, 4) ~= "PNG" then return reply(400, "json", "{}") end
    return write(DIR .. dir .. name .. ".png", body) and send_json("{}") or reply(500, "json", "{}")
  elseif path == "/usebanner" or path == "/useskin" then -- OBS notices the new picture by itself within a second
    local name = query:match("^name=([%w%-]+)$")
    local skin = path == "/useskin"
    local pic = name and read(DIR .. (skin and "skins/" or "banners/") .. name .. ".png")
    if pic == nil then return reply(404, "json", "{}") end
    return write(DIR .. (skin and "replay-frame.png" or "banner.png"), pic) and send_json("{}") or reply(500, "json", "{}")
  elseif path == "/key" then
    local key = body:match("^%s*(.-)%s*$")
    assets, key_problem = {}, nil
    if key == "" then os.remove(KEYFILE) return send_json('{"on":false}') end
    if #key < 20 or #key > 6000 or not key:match("^[%w%+/=%-_%.]+$") then return reply(400, "json", "{}") end
    if not write(KEYFILE, key) then return reply(500, "json", "{}") end
    return send_json('{"on":true}')
  elseif path == "/render" then
    local name = query:match("^name=([%w%-]+)$")
    local ext = body:sub(2, 4) == "PNG" and ".png" or (body:sub(1, 4) == "RIFF" and body:sub(9, 12) == "WEBP" and ".webp")
    if name == nil or #name > 60 or not ext then return reply(400, "json", "{}") end
    if not write(MATCH .. "players/" .. name .. ext, body) then return reply(500, "json", "{}") end
    return send_json('{"url":' .. js("match/players/" .. name .. ext .. "?" .. os.time()) .. "}")
  elseif path == "/badge" then
    local team, ext = query:match("team=(%a+)"), query:match("ext=(%a+)")
    if (team ~= "home" and team ~= "away") or not (ext == "png" or ext == "jpg" or ext == "webp") or #body == 0 then return reply(400, "json", "{}") end
    local name = "match/" .. team .. "-badge." .. ext
    if not write(DIR .. name, body) then return reply(500, "json", "{}") end
    return send_json('{"url":' .. js(name .. "?" .. os.time()) .. "}")
  end
  return reply(404, "json", "{}")
end

-- an error that only means "nothing yet, ask again later"
local function again()
  if WINDOWS then return net.WSAGetLastError() == 10035 end
  local e = ffi.errno()
  return e == 11 or e == 115 or e == 4
end

-- Browsers open spare connections and leave them empty. Those are let go quickly, because
-- waiting for them held everything else up. Used ones stay open for the next request.
local EMPTY, STUCK, IDLE = 16, 160, 1200   -- in steps of 25 ms

local function client_step(c)
  c.age = c.age + 1
  if c.size == 0 then
    if c.age > (c.used and IDLE or EMPTY) then return false end
  elseif c.age > STUCK then
    log("Dropped a stuck connection: " .. (c.out and ("sent " .. c.sent .. " of " .. #c.out) or ("got " .. c.size .. " of " .. tostring(c.need))))
    return false
  end
  if c.out == nil then
    while true do
      local n = tonumber(net.recv(c.s, rbuf, 65536, 0))
      if n == 0 then return false end
      if n < 0 then
        if not again() then return false end
        break
      end
      c.size, c.age = c.size + n, 0
      if c.size > 9000000 then return false end
      c.parts[#c.parts + 1] = ffi.string(rbuf, n)
    end
    if #c.parts == 0 then return true end
    if not c.need then
      local t = table.concat(c.parts)
      c.parts = { t }
      local _, e = t:find("\r\n\r\n", 1, true)
      if e == nil then return c.size < 65536 end
      c.need, c.headlen = e + (tonumber(t:sub(1, e):match("\r\n[Cc]ontent%-[Ll]ength: *(%d+)")) or 0), e
    end
    if c.size < c.need then return true end
    local t = table.concat(c.parts)
    local method, target = t:match("^(%u+) (%S+)")
    if method == nil then return false end
    local path, query = target:match("^([^?]*)%??(.*)$")
    local ok, out = pcall(handle, method, path, query, t:sub(1, c.headlen - 2), t:sub(c.headlen + 1, c.need))
    if not ok then log("Editor error: " .. tostring(out)) out = reply(500, "json", "{}") end
    c.out, c.sent, c.rest = out, 0, t:sub(c.need + 1)
    c.ptr = ffi.cast("const char*", c.out)
  end
  while c.sent < #c.out do
    local n = tonumber(net.send(c.s, c.ptr + c.sent, math.min(#c.out - c.sent, 262144), NOSIGNAL))
    if n <= 0 then return again() end
    c.sent, c.age = c.sent + n, 0
  end
  -- ready for the next request on the same connection
  c.parts, c.size, c.age, c.used = #c.rest > 0 and { c.rest } or {}, #c.rest, 0, true
  c.out, c.ptr, c.need, c.headlen, c.rest = nil, nil, nil, nil, nil
  return true
end

local function serve()
  start_pending()
  if listener == nil then return end
  for _, l in pairs({ listener, listener6 }) do
    while #clients < 64 do
      local s = net.accept(l, nil, nil)
      if s == BAD then break end
      nonblock(s)
      clients[#clients + 1] = { s = s, parts = {}, size = 0, age = 0 }
    end
  end
  for i = #clients, 1, -1 do
    if not client_step(clients[i]) then
      sock_close(clients[i].s)
      table.remove(clients, i)
    end
  end
end

---------------------------------------------------------------- updates
-- New versions are downloaded in the background while OBS is open and put in place the next time it starts
-- (lineups.lua does that), so nothing changes in the middle of a stream. Every file is checked against the
-- list first. Match, teams, pictures, banners people made and the Roblox key are never part of an update.
local UP = DIR .. "update/"
local build, staged, up, next_check = 0, false, nil, 0
cz_update = function() return { build = build, staged = staged } end
local PERSONAL = { ["banner.png"] = true, ["replay-frame.png"] = true, ["face.png"] = true }
local KINDS = { html = true, js = true, lua = true, css = true, png = true, webmanifest = true }

local function allowed(path)
  if path:find("..", 1, true) or PERSONAL[path] then return false end
  if path:match("^fonts/[%w%-]+%.woff2$") or path:match("^fonts/[%w%-]+%.txt$") then return true end
  local pic = path:match("^banners/([%w%-]+)%.png$") or path:match("^skins/([%w%-]+)%.png$") or path:match("^boards/([%w%-]+)%.png$")
  if pic then return pic ~= "live" and not pic:match("^lay%-") and not pic:match("^logo%-") end
  return KINDS[path:match("^[%w%-]+%.(%a+)$") or ""] == true
end

-- SHA-256, a little at a time so OBS never stutters
local bit = require("bit")
local band, bxor, bnot, ror, rshift, tobit = bit.band, bit.bxor, bit.bnot, bit.ror, bit.rshift, bit.tobit
local K256 = ffi.new("int32_t[64]")
do
  local n, i = 2, 0
  while i < 64 do
    local prime = true
    for d = 2, math.floor(math.sqrt(n)) do if n % d == 0 then prime = false break end end
    if prime then local r = n ^ (1 / 3) K256[i] = tobit(math.floor((r - math.floor(r)) * 4294967296)) i = i + 1 end
    n = n + 1
  end
end
local function sha256(data)
  local n = #data
  local tail = "\128" .. ("\0"):rep((55 - n) % 64) .. string.char(0, 0, 0, band(rshift(math.floor(n / 536870912), 0), 255))
    .. string.char(band(rshift(n, 21), 255), band(rshift(n, 13), 255), band(rshift(n, 5), 255), band(n * 8, 255))
  data = data .. tail
  local p, w = ffi.cast("const uint8_t *", data), ffi.new("int32_t[64]")
  local h = ffi.new("int32_t[8]", 0x6a09e667, tobit(0xbb67ae85), 0x3c6ef372, tobit(0xa54ff53a), 0x510e527f, tobit(0x9b05688c), 0x1f83d9ab, 0x5be0cd19)
  for o = 0, #data - 64, 64 do
    for i = 0, 15 do local q = o + i * 4 w[i] = bit.bor(bit.lshift(p[q], 24), bit.lshift(p[q + 1], 16), bit.lshift(p[q + 2], 8), p[q + 3]) end
    for i = 16, 63 do
      local a, b = w[i - 15], w[i - 2]
      w[i] = tobit(w[i - 16] + bxor(ror(a, 7), ror(a, 18), rshift(a, 3)) + w[i - 7] + bxor(ror(b, 17), ror(b, 19), rshift(b, 10)))
    end
    local a, b, c, d, e, f, g, k = h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]
    for i = 0, 63 do
      local t1 = tobit(k + bxor(ror(e, 6), ror(e, 11), ror(e, 25)) + bxor(band(e, f), band(bnot(e), g)) + K256[i] + w[i])
      local t2 = tobit(bxor(ror(a, 2), ror(a, 13), ror(a, 22)) + bxor(band(a, b), band(a, c), band(b, c)))
      k, g, f, e, d, c, b, a = g, f, e, tobit(d + t1), c, b, a, tobit(t1 + t2)
    end
    h[0], h[1], h[2], h[3] = tobit(h[0] + a), tobit(h[1] + b), tobit(h[2] + c), tobit(h[3] + d)
    h[4], h[5], h[6], h[7] = tobit(h[4] + e), tobit(h[5] + f), tobit(h[6] + g), tobit(h[7] + k)
    if o % 131072 == 0 and o > 0 then coroutine.yield() end
  end
  local r = {}
  for i = 0, 7 do r[i + 1] = bit.tohex(h[i]) end
  return table.concat(r)
end

-- the list: "cinzavyn 12" and then one "<sha256> <size> <path>" per line
local function listed(text)
  local v = text and tonumber(text:match("^cinzavyn (%d+)\n"))
  if v == nil then return nil end
  local files, total = {}, 0
  for sum, size, path in text:gmatch("\n(%x+) (%d+) ([^\n]+)") do
    size = tonumber(size)
    total = total + size
    if #sum ~= 64 or not allowed(path) or total > 80000000 or #files > 500 then return nil end
    files[#files + 1] = { sum = sum, size = size, path = path }
  end
  return v, files
end

local function update_url()
  local u = (read(DIR .. "update-from.txt") or ""):match("^%s*(%S+)%s*$")
  return u and u:match("^https://raw%.githubusercontent%.com/[%w%-%._/]+/$")
end

local function fetch(lines, secs)
  os.remove(UP .. "done.txt")
  lines[#lines + 1] = finished_marker()[1]
  lines[#lines + 1] = 'output = "' .. UP .. 'done.txt"'
  write(UP .. "request.txt", table.concat(lines, "\n") .. "\n")
  run('curl -s -f -L -m ' .. secs .. ' -K "' .. UP .. 'request.txt"')
  for _ = 1, secs * 10 + 600 do
    coroutine.yield(true)
    if read(UP .. "done.txt") then return true end
  end
  return false
end

local function update()
  local base = update_url()
  if base == nil or staged then return end
  os.remove(UP .. "new.txt")
  if not fetch({ 'url = "' .. base .. 'files.txt?' .. os.time() .. '"', 'output = "' .. UP .. 'new.txt"' }, 30) then return end
  local text = read(UP .. "new.txt")
  local v, files = listed(text)
  if v == nil or v <= build then return end
  local _, old = listed(read(UP .. "installed.txt"))
  local have = {}
  for _, f in ipairs(old or {}) do have[f.path] = f.sum end
  local want, lines = {}, {}
  for _, f in ipairs(files) do
    local sum = have[f.path]
    if sum == nil then local mine = read(DIR .. f.path) sum = mine and #mine == f.size and sha256(mine) end
    if sum ~= f.sum then
      want[#want + 1] = f
      os.remove(UP .. "f" .. #want)
      lines[#lines + 1] = 'url = "' .. base .. f.path .. "?" .. f.sum:sub(1, 12) .. '"'
      lines[#lines + 1] = 'output = "' .. UP .. "f" .. #want .. '"'
    end
  end
  if #want > 0 and not fetch(lines, 180) then return end
  local ready = {}
  for i, f in ipairs(want) do
    local data = read(UP .. "f" .. i)
    if data == nil or #data ~= f.size or sha256(data) ~= f.sum then log("The update didn't download completely. Trying again later") return end
    ready[i] = i .. " " .. f.size .. " " .. f.path .. "\n"
  end
  write(UP .. "new.txt", text)
  staged = write(UP .. "ready.txt", table.concat(ready))
  log("Version " .. v .. " is ready. It starts the next time OBS opens")
end

local function update_step()
  if up then
    local ok, why = coroutine.resume(up)
    if not ok then log("Update: " .. tostring(why)) end
    if coroutine.status(up) == "dead" then up = nil end
  elseif os.time() >= next_check then
    next_check = os.time() + 1800
    if not staged and update_url() then up = coroutine.create(update) end
  end
end

-- Roblox's default smile comes from the copy of Roblox on this PC
local function find_smile()
  if read(DIR .. "face.png") then return end
  for _, root in ipairs({ (os.getenv("LOCALAPPDATA") or "") .. "/Roblox/Versions", "C:/Program Files (x86)/Roblox/Versions" }) do
    local d = obs.os_opendir(root)
    while d ~= nil do
      local e = obs.os_readdir(d)
      if e == nil then break end
      local pic = e.d_name ~= "." and e.d_name ~= ".." and read(root .. "/" .. e.d_name .. "/content/textures/face.png")
      if pic and pic:sub(2, 4) == "PNG" then write(DIR .. "face.png", pic) break end
    end
    if d ~= nil then obs.os_closedir(d) end
    if read(DIR .. "face.png") then return end
  end
end

---------------------------------------------------------------- main loop
local function poll()
  poll_job()
  if banner_now ~= nil then banner() end
  cover()
  if showing and showing ~= "pregame" and not pending then
    ticks = ticks + 1
    if ticks >= total_ticks then
      if showing == "closing" then
        showing = nil
        set_layer(LINEUP, false)
        note("cz_busy", "")
      else hide() end
    end
  end
end

-- pick up a newer version of a page
local function refresh(src)
  local props = obs.obs_source_properties(src)
  local btn = obs.obs_properties_get(props, "refreshnocache")
  if btn ~= nil then obs.obs_property_button_clicked(btn, src) end
  obs.obs_properties_destroy(props)
end

-- a game window bigger or smaller than the stream (a 1440p monitor, say) is fitted to it, unless it was moved or resized by hand
local function fit_game()
  local main = obs.obs_get_source_by_name(MAIN_SCENE)
  if main == nil then return end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(main), "ROBLOX")
  if item ~= nil and obs.obs_sceneitem_get_bounds_type(item) == obs.OBS_BOUNDS_NONE then
    local pos, sc = obs.vec2(), obs.vec2()
    obs.obs_sceneitem_get_pos(item, pos)
    obs.obs_sceneitem_get_scale(item, sc)
    if pos.x == 0 and pos.y == 0 and sc.x == 1 and sc.y == 1 then
      local ovi = obs.obs_video_info()
      obs.obs_get_video_info(ovi)
      local b = obs.vec2()
      b.x, b.y = ovi.base_width, ovi.base_height
      obs.obs_sceneitem_set_bounds_type(item, obs.OBS_BOUNDS_SCALE_INNER)
      obs.obs_sceneitem_set_bounds_alignment(item, 0)
      obs.obs_sceneitem_set_bounds(item, b)
      log("The game picture now fits the stream, whatever size the monitor is")
    end
  end
  obs.obs_source_release(main)
end

-- Compress only the standard banner transform, once. Keep the lower edge fixed.
local function shorten_banner()
  item_do(BANNER, function(i)
    if obs.obs_sceneitem_get_alignment(i) ~= 5 or obs.obs_sceneitem_get_bounds_type(i) ~= 0 then return end
    local scale, pos = obs.vec2(), obs.vec2()
    obs.obs_sceneitem_get_scale(i, scale)
    if scale.x <= 0 or math.abs(scale.y - scale.x) > 0.0001 then return end
    obs.obs_sceneitem_get_pos(i, pos)
    local height = obs.obs_source_get_height(obs.obs_sceneitem_get_source(i))
    if height == 0 then height = 220 end
    pos.y = pos.y + height * scale.y * 0.1
    scale.y = scale.y * 0.9
    obs.obs_sceneitem_set_scale(i, scale)
    obs.obs_sceneitem_set_pos(i, pos)
  end)
end

local function autostart()
  obs.remove_current_callback()
  if not pcall(fit_game) then log("Couldn't fit the game picture") end
  set_layer(LINEUP, false)
  note("cz_busy", "")
  note("cz_replay", "")
  if not pcall(shorten_banner) then log("Could not adjust banner height") end
  if not pcall(banner_fade) then log("The banner will switch without a fade") end
  banner(true)
  -- keep the page loaded in the background so it can start instantly
  local src = obs.obs_get_source_by_name(LINEUP)
  if src ~= nil then
    local st = obs.obs_source_get_settings(src)
    if obs.obs_data_get_bool(st, "shutdown") or obs.obs_data_get_bool(st, "restart_when_active")
      or obs.obs_data_get_string(st, "local_file") ~= DIR .. "show.html" then
      obs.obs_data_set_string(st, "local_file", DIR .. "show.html")
      obs.obs_data_set_bool(st, "shutdown", false)
      obs.obs_data_set_bool(st, "restart_when_active", false)
      obs.obs_source_update(src, st)
    end
    -- graphics have no sound any more: put the audio settings back if an earlier version changed them
    if obs.obs_data_get_string(st, "cz_audio") ~= "" then
      obs.obs_data_erase(st, "cz_audio")
      obs.obs_data_set_bool(st, "reroute_audio", false)
      obs.obs_source_update(src, st)
      obs.obs_source_set_monitoring_type(src, obs.OBS_MONITORING_TYPE_NONE)
    end
    refresh(src)
    obs.obs_data_release(st)
    obs.obs_source_release(src)
  end
  local small = obs.obs_get_source_by_name(BOARD)
  if small ~= nil then
    local st = obs.obs_source_get_settings(small)
    if obs.obs_data_get_string(st, "local_file") ~= DIR .. "score.html" then
      obs.obs_data_set_string(st, "local_file", DIR .. "score.html")
      obs.obs_source_update(small, st)
    end
    refresh(small)
    obs.obs_data_release(st)
    obs.obs_source_release(small)
  end
end

local function open_editor()
  if port == nil then log("The line-up editor isn't running") return false end
  local url = "http://" .. NICE .. ":" .. port .. "/"
  if WINDOWS then ffi.load("shell32").ShellExecuteA(nil, "open", url, nil, nil, 1) end
  return false
end

---------------------------------------------------------------- OBS script hooks
function script_description()
  return "<b>Line-ups</b><br>Open the editor, choose the team size, then type each player's Roblox ID or username.<br>"
    .. "Press F7 to show them on stream. Press F7 again to take them off."
end

function script_properties()
  local p = obs.obs_properties_create()
  obs.obs_properties_add_button(p, "open", "Open line-up editor", open_editor)
  obs.obs_properties_add_button(p, "toggle", "Show / hide line-ups", function() last_press = 0 on_hotkey(true) return false end)
  obs.obs_properties_add_text(p, "addr", "Address: http://" .. NICE .. ":" .. (port or PORT) .. "\nYou can also add it to OBS with Docks > Custom Browser Docks.", obs.OBS_TEXT_INFO)
  return p
end

function script_load(s)
  hotkey = obs.obs_hotkey_register_frontend("cinzavyn_lineups", "Line-ups on/off", on_hotkey)
  local keys = obs.obs_data_get_array(s, "lineups_hotkey")
  obs.obs_hotkey_load(hotkey, keys)
  obs.obs_data_array_release(keys)
  obs.os_mkdirs(DIR .. "update")
  for _, d in ipairs({ "match/players", "match/assets", "crests", "teams", "banners", "skins", "boards" }) do obs.os_mkdirs(DIR .. d) end
  build = listed(read(UP .. "installed.txt")) or 0
  staged = read(UP .. "ready.txt") ~= nil
  next_check = os.time() + 20
  pcall(find_smile)
  serve_start()
  obs.timer_add(serve, 25)
  obs.timer_add(update_step, 100)
  obs.timer_add(poll, TICK)
  obs.timer_add(autostart, 3000)
end

function script_save(s)
  local keys = obs.obs_hotkey_save(hotkey)
  obs.obs_data_set_array(s, "lineups_hotkey", keys)
  obs.obs_data_array_release(keys)
end

function script_unload()
  for _, c in ipairs(clients) do sock_close(c.s) end
  clients = {}
  if listener ~= nil then sock_close(listener) listener = nil end
  if listener6 ~= nil then sock_close(listener6) listener6 = nil end
end
