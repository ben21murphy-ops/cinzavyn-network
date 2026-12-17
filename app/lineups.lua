-- Cinzavyn Network: the part OBS loads. It puts a downloaded update in place first, then starts
-- the real script (lineups-main.lua). Updates only ever replace the program's own files, never anything you made.
local DIR, MAIN = script_path(), "lineups-main.lua"

local function read(path)
  local f = io.open(path, "rb")
  if f == nil then return nil end
  local t = f:read("*a")
  f:close()
  return t
end

local function write(path, data)
  local f = io.open(path, "wb")
  if f == nil then return false end
  local ok = f:write(data)
  f:close()
  return ok ~= nil
end

-- lineups-main.lua has already downloaded and checked these files. Whichever script OBS starts first does this
local function apply()
  local ready = DIR .. "update/ready.txt"
  local todo, list = read(ready), {}
  if todo == nil then return end
  for n, size, path in todo:gmatch("(%d+) (%d+) ([%w%-%./]+)\n") do
    local data = read(DIR .. "update/f" .. n)
    if data == nil or #data ~= tonumber(size) or path:find("..", 1, true) then os.remove(ready) return end
    list[#list + 1] = { path = path, data = data, part = DIR .. "update/f" .. n }
  end
  for _, f in ipairs(list) do
    if f.path:match("%-main%.lua$") then write(DIR .. "update/last-" .. f.path, read(DIR .. f.path) or "") end
  end
  for _, f in ipairs(list) do
    if not write(DIR .. f.path, f.data) then return end -- tried again next time
  end
  write(DIR .. "update/installed.txt", read(DIR .. "update/new.txt") or "")
  os.remove(ready)
  for _, f in ipairs(list) do os.remove(f.part) end
  obslua.script_log(obslua.LOG_INFO, "Updated " .. #list .. " files")
end
pcall(apply)

local start, why = loadfile(DIR .. MAIN)
if start == nil then
  obslua.script_log(obslua.LOG_WARNING, tostring(why))
  start = loadfile(DIR .. "update/last-" .. MAIN) -- a broken file: use the one from before
end
if start then start() end
