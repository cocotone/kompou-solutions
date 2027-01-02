-- StarLua は、落ちてくる星を受け止める小さなゲーム。LÖVE で作り、画像などの素材もコードで描く。
local W, H, PADDLE_W, PADDLE_Y = 640, 480, 90, 440
local VERSION = "1.0.0"
local player, starX, starY, score, lives
local best, ticks, selftest = 0, 0, false

local function drop() starX, starY = love.math.random(20, W - 20), -10 end

local function reset()
  player, score, lives = W / 2, 0, 3
  drop()
end

function love.load(args)
  for _, a in ipairs(args) do selftest = selftest or a == "--selftest" end
  -- 記録は、LÖVE が利用者ごとのフォルダーに置く。インストール先（Program Files など）には書き込めない
  best = tonumber((love.filesystem.read("best.txt"))) or 0
  reset()
end

function love.update(dt)
  ticks = ticks + 1
  -- 自己診断：実際に画面を出して 60 回更新できたら、正常に終わる
  if selftest and ticks > 60 then
    print(("StarLua %s：画面を出して %d 回更新した"):format(VERSION, ticks - 1))
    love.event.quit(0)
    return
  end
  if lives == 0 then return end
  local step = 60 * dt
  if love.keyboard.isDown("left") then player = player - 7 * step end
  if love.keyboard.isDown("right") then player = player + 7 * step end
  player = math.min(math.max(player, PADDLE_W / 2), W - PADDLE_W / 2)
  starY = starY + (4 + score * 0.2) * step
  if starY >= PADDLE_Y and starY < PADDLE_Y + 20 and math.abs(starX - player) < PADDLE_W / 2 + 8 then
    score = score + 1
    drop()
  elseif starY > H then
    lives = lives - 1
    drop()
    if lives == 0 and score > best then
      best = score
      if not selftest then love.filesystem.write("best.txt", tostring(best)) end
    end
  end
end

function love.keypressed(key)
  if key == "space" and lives == 0 then reset() end
end

function love.draw()
  love.graphics.clear(0.08, 0.11, 0.23)
  love.graphics.setColor(1, 0.85, 0.29)
  love.graphics.circle("fill", starX, starY, 8)
  love.graphics.setColor(0.37, 0.52, 0.9)
  love.graphics.rectangle("fill", player - PADDLE_W / 2, PADDLE_Y, PADDLE_W, 12)
  love.graphics.setColor(1, 1, 1)
  love.graphics.print(("SCORE %d   BEST %d   LIVES %d"):format(score, best, lives), 16, 16)
  if lives == 0 then love.graphics.print("GAME OVER - PRESS SPACE", 16, 48) end
end
