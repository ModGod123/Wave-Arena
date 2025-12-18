import React, { useState, useEffect, useRef } from 'react';

const ArenaShooter = () => {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('menu');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [showUpgrades, setShowUpgrades] = useState(false);
  const gameRef = useRef({
    player: { 
      x: 400, y: 300, size: 20, speed: 5, health: 100, maxHealth: 100,
      stamina: 100, maxStamina: 100, isDashing: false, dashTime: 0,
      dashCooldown: 0, invulnerable: false
    },
    bullets: [],
    enemies: [],
    particles: [],
    keys: {},
    mouse: { x: 0, y: 0 },
    wave: 1,
    enemiesThisWave: 5,
    enemiesKilled: 0,
    lastShot: 0,
    shootCooldown: 150,
    bulletDamage: 1,
    extraBullets: 0,
    piercing: false,
    lifeSteal: false
  });

  const upgrades = [
    { 
      id: 'health', 
      name: 'Health Boost', 
      desc: 'Increase max health by 25 and restore to full',
      icon: '❤️'
    },
    { 
      id: 'damage', 
      name: 'More Damage', 
      desc: 'Bullets deal +1 damage',
      icon: '💥'
    },
    { 
      id: 'multishot', 
      name: 'Multi-Shot', 
      desc: 'Fire an additional bullet',
      icon: '🔫'
    },
    { 
      id: 'speed', 
      name: 'Swift Feet', 
      desc: 'Move 20% faster',
      icon: '⚡'
    },
    { 
      id: 'firerate', 
      name: 'Rapid Fire', 
      desc: 'Shoot 25% faster',
      icon: '🔥'
    },
    { 
      id: 'piercing', 
      name: 'Piercing Shots', 
      desc: 'Bullets go through enemies',
      icon: '🎯'
    },
    { 
      id: 'stamina', 
      name: 'Endurance', 
      desc: 'Increase max stamina by 50',
      icon: '🏃'
    },
    { 
      id: 'lifesteal', 
      name: 'Life Steal', 
      desc: 'Heal 2 HP per enemy killed',
      icon: '🩸'
    }
  ];

  const getRandomUpgrades = () => {
    const shuffled = [...upgrades].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  };

  const [currentUpgrades, setCurrentUpgrades] = useState(getRandomUpgrades());

  const applyUpgrade = (upgradeId) => {
    const game = gameRef.current;
    
    switch(upgradeId) {
      case 'health':
        game.player.maxHealth += 25;
        game.player.health = game.player.maxHealth;
        break;
      case 'damage':
        game.bulletDamage += 1;
        break;
      case 'multishot':
        game.extraBullets += 1;
        break;
      case 'speed':
        game.player.speed *= 1.2;
        break;
      case 'firerate':
        game.shootCooldown *= 0.75;
        break;
      case 'piercing':
        game.piercing = true;
        break;
      case 'stamina':
        game.player.maxStamina += 50;
        game.player.stamina = game.player.maxStamina;
        break;
      case 'lifesteal':
        game.lifeSteal = true;
        break;
    }
    
    setShowUpgrades(false);
    setCurrentUpgrades(getRandomUpgrades());
    setGameState('playing');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let animationId;

    const handleKeyDown = (e) => {
      gameRef.current.keys[e.key.toLowerCase()] = true;
      
      //sash with space
      if (e.key === ' ' && gameState === 'playing') {
        e.preventDefault();
        dash();
      }
    };

    const handleKeyUp = (e) => {
      gameRef.current.keys[e.key.toLowerCase()] = false;
    };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      gameRef.current.mouse.x = e.clientX - rect.left;
      gameRef.current.mouse.y = e.clientY - rect.top;
    };

    const handleMouseDown = () => {
      if (gameState === 'playing') {
        shoot();
      }
    };

    const dash = () => {
      const game = gameRef.current;
      const now = Date.now();
      
      if (game.player.stamina >= 50 && !game.player.isDashing && now > game.player.dashCooldown) {
        game.player.stamina -= 50;
        game.player.isDashing = true;
        game.player.invulnerable = true;
        game.player.dashTime = now + 200; // dash time
        game.player.dashCooldown = now + 300;
        
        // Dash direction 
        const dx = game.mouse.x - game.player.x;
        const dy = game.mouse.y - game.player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        game.player.dashVx = (dx / dist) * 25;
        game.player.dashVy = (dy / dist) * 25;
      }
    };

    const shoot = () => {
      const now = Date.now();
      if (now - gameRef.current.lastShot < gameRef.current.shootCooldown) return;
      
      const game = gameRef.current;
      const dx = game.mouse.x - game.player.x;
      const dy = game.mouse.y - game.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      const baseAngle = Math.atan2(dy, dx);
      const numBullets = 1 + game.extraBullets;
      const spread = game.extraBullets > 0 ? 0.3 : 0;
      
      for (let i = 0; i < numBullets; i++) {
        const angle = baseAngle + (i - (numBullets - 1) / 2) * spread;
        
        game.bullets.push({
          x: game.player.x,
          y: game.player.y,
          vx: Math.cos(angle) * 12,
          vy: Math.sin(angle) * 12,
          size: 5,
          damage: game.bulletDamage,
          piercing: game.piercing,
          hitEnemies: new Set()
        });
      }
      
      game.lastShot = now;
    };

    const spawnEnemy = () => {
      const side = Math.floor(Math.random() * 4);
      let x, y;
      
      switch(side) {
        case 0: x = Math.random() * 800; y = -20; break;
        case 1: x = 820; y = Math.random() * 600; break;
        case 2: x = Math.random() * 800; y = 620; break;
        case 3: x = -20; y = Math.random() * 600; break;
      }
      
      const rand = Math.random();
      let type, size, speed, health, maxHealth;
      
      if (rand > 0.85) {
        type = 'tank';
        size = 25;
        speed = 1;
        health = maxHealth = 5;
      } else if (rand > 0.6) {
        type = 'fast';
        size = 15;
        speed = 3;
        health = maxHealth = 1;
      } else {
        type = 'normal';
        size = 20;
        speed = 1.5;
        health = maxHealth = 2;
      }
      
      gameRef.current.enemies.push({ x, y, size, speed, health, maxHealth, type });
    };

    const createParticles = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        gameRef.current.particles.push({
          x, y,
          vx: Math.cos(angle) * (2 + Math.random() * 2),
          vy: Math.sin(angle) * (2 + Math.random() * 2),
          size: 3 + Math.random() * 3,
          color,
          life: 1
        });
      }
    };

    const update = () => {
      if (gameState !== 'playing') return;
      
      const game = gameRef.current;
      const now = Date.now();
      
      // dash
      if (game.player.isDashing && now < game.player.dashTime) {
        game.player.x += game.player.dashVx;
        game.player.y += game.player.dashVy;
      } else if (game.player.isDashing) {
        game.player.isDashing = false;
        game.player.invulnerable = false;
      }
      
      // movement
      if (!game.player.isDashing) {
        if (game.keys['w'] || game.keys['arrowup']) game.player.y -= game.player.speed;
        if (game.keys['s'] || game.keys['arrowdown']) game.player.y += game.player.speed;
        if (game.keys['a'] || game.keys['arrowleft']) game.player.x -= game.player.speed;
        if (game.keys['d'] || game.keys['arrowright']) game.player.x += game.player.speed;
      }
      
      game.player.x = Math.max(game.player.size, Math.min(800 - game.player.size, game.player.x));
      game.player.y = Math.max(game.player.size, Math.min(600 - game.player.size, game.player.y));
      
      // Stamina regen
      if (game.player.stamina < game.player.maxStamina && now > game.player.dashCooldown) {
        game.player.stamina = Math.min(game.player.maxStamina, game.player.stamina + 0.5);
      }
      
      //bullets
      game.bullets = game.bullets.filter(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        return bullet.x > 0 && bullet.x < 800 && bullet.y > 0 && bullet.y < 600;
      });
      
      //enemy
      game.enemies.forEach(enemy => {
        const dx = game.player.x - enemy.x;
        const dy = game.player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        enemy.x += (dx / dist) * enemy.speed;
        enemy.y += (dy / dist) * enemy.speed;
      });
      
      // Bullet collision
      game.bullets = game.bullets.filter(bullet => {
        let shouldRemove = false;
        
        game.enemies = game.enemies.filter(enemy => {
          if (bullet.piercing && bullet.hitEnemies.has(enemy)) {
            return true;
          }
          
          const dx = bullet.x - enemy.x;
          const dy = bullet.y - enemy.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist < bullet.size + enemy.size) {
            enemy.health -= bullet.damage;
            
            if (bullet.piercing) {
              bullet.hitEnemies.add(enemy);
            } else {
              shouldRemove = true;
            }
            
            if (enemy.health <= 0) {
              const colors = { normal: '#ef4444', fast: '#fbbf24', tank: '#8b5cf6' };
              createParticles(enemy.x, enemy.y, colors[enemy.type]);
              const points = { normal: 10, fast: 15, tank: 25 };
              setScore(s => s + points[enemy.type]);
              game.enemiesKilled++;
              
              if (game.lifeSteal) {
                game.player.health = Math.min(game.player.maxHealth, game.player.health + 2);
              }
              
              if (game.enemiesKilled >= game.enemiesThisWave) {
                setShowUpgrades(true);
                setGameState('upgrade');
              }
              return false;
            }
          }
          return true;
        });
        return !shouldRemove;
      });
      
      // dash collision
      if (game.player.isDashing) {
        game.enemies = game.enemies.filter(enemy => {
          const dx = game.player.x - enemy.x;
          const dy = game.player.y - enemy.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist < game.player.size + enemy.size) {
            const colors = { normal: '#ef4444', fast: '#fbbf24', tank: '#8b5cf6' };
            createParticles(enemy.x, enemy.y, colors[enemy.type], 12);
            const points = { normal: 10, fast: 15, tank: 25};
            setScore(s => s + points[enemy.type]);
            game.enemiesKilled++;
            
            if (game.lifeSteal) {
              game.player.health = Math.min(game.player.maxHealth, game.player.health + 2);
            }
            
            if (game.enemiesKilled >= game.enemiesThisWave) {
              setShowUpgrades(true);
              setGameState('upgrade');
            }
            return false;
          }
          return true;
        });
      }
      
      // collistion
      if (!game.player.invulnerable) {
        game.enemies.forEach(enemy => {
          const dx = game.player.x - enemy.x;
          const dy = game.player.y - enemy.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist < game.player.size + enemy.size) {
            game.player.health -= 0.5;
            if (game.player.health <= 0) {
              setGameState('gameover');
              setHighScore(s => Math.max(s, score));
            }
          }
        });
      }
      
      //particles
      game.particles = game.particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= 0.02;
        return p.life > 0;
      });
      
      // enemy spawner
      if (game.enemies.length < game.wave + 4) {
        if (Math.random() < 0.02 * game.wave) {
          spawnEnemy();
        }
      }
    };

    const draw = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 800, 600);
      
      if (gameState === 'playing' || gameState === 'upgrade') {
        const game = gameRef.current;
        
        //particles
        game.particles.forEach(p => {
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        
        //bullets
        ctx.fillStyle = '#22d3ee';
        game.bullets.forEach(bullet => {
          ctx.beginPath();
          ctx.arc(bullet.x, bullet.y, bullet.size, 0, Math.PI * 2);
          ctx.fill();
        });
        
        //enemys
        game.enemies.forEach(enemy => {
          const colors = { normal: '#ef4444', fast: '#fbbf24', tank: '#8b5cf6'};
          ctx.fillStyle = colors[enemy.type];
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, enemy.size, 0, Math.PI * 2);
          ctx.fill();
          
          if (enemy.health < enemy.maxHealth) {
            ctx.fillStyle = '#000';
            ctx.fillRect(enemy.x - enemy.size, enemy.y - enemy.size - 5, enemy.size * 2, 3);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(enemy.x - enemy.size, enemy.y - enemy.size - 5, enemy.size * 2 * (enemy.health / enemy.maxHealth), 3);
          }
        });
        
        //play er
        if (game.player.isDashing) {
          ctx.fillStyle = '#fbbf24';
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#fbbf24';
        } else {
          ctx.fillStyle = '#3b82f6';
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(game.player.x, game.player.y, game.player.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        //Mouse/crosshair
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(game.mouse.x - 10, game.mouse.y);
        ctx.lineTo(game.mouse.x + 10, game.mouse.y);
        ctx.moveTo(game.mouse.x, game.mouse.y - 10);
        ctx.lineTo(game.mouse.x, game.mouse.y + 10);
        ctx.stroke();
        
        //HUD
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px Arial';
        ctx.fillText(`Score: ${score}`, 10, 30);
        ctx.fillText(`Wave: ${game.wave}`, 10, 60);
        ctx.fillText(`Kills: ${game.enemiesKilled}/${game.enemiesThisWave}`, 10, 90);
        
        //Health bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(10, 540, 200, 20);
        ctx.fillStyle = game.player.health > 30 ? '#22c55e' : '#ef4444';
        ctx.fillRect(10, 540, 200 * (game.player.health / game.player.maxHealth), 20);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(10, 540, 200, 20);
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.fillText('HEALTH', 15, 535);
        
        //Stamina bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(10, 570, 200, 20);
        ctx.fillStyle = game.player.stamina >= 50 ? '#fbbf24' : '#64748b';
        ctx.fillRect(10, 570, 200 * (game.player.stamina / game.player.maxStamina), 20);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(10, 570, 200, 20);
        ctx.fillStyle = '#fff';
        ctx.fillText('STAMINA (SPACE)', 15, 565);
      }
    };

    const gameLoop = () => {
      update();
      draw();
      animationId = requestAnimationFrame(gameLoop);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);

    if (gameState === 'playing' || gameState === 'upgrade') {
      gameLoop();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      cancelAnimationFrame(animationId);
    };
  }, [gameState, score]);

  const startGame = () => {
    gameRef.current = {
      player: { 
        x: 400, y: 300, size: 20, speed: 5, health: 100, maxHealth: 100,
        stamina: 100, maxStamina: 100, isDashing: false, dashTime: 0,
        dashCooldown: 0, invulnerable: false
      },
      bullets: [],
      enemies: [],
      particles: [],
      keys: {},
      mouse: { x: 400, y: 300 },
      wave: 1,
      enemiesThisWave: 5,
      enemiesKilled: 0,
      lastShot: 0,
      shootCooldown: 150,
      bulletDamage: 1,
      extraBullets: 0,
      piercing: false,
      lifeSteal: false
    };
    setScore(0);
    setShowUpgrades(false);
    setCurrentUpgrades(getRandomUpgrades());
    setGameState('playing');
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-4">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="border-4 border-cyan-400 rounded-lg shadow-2xl"
          style={{ cursor: gameState === 'playing' ? 'none' : 'default' }}
        />
        
        {gameState === 'menu' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 bg-opacity-95 rounded-lg">
            <h1 className="text-6xl font-bold text-cyan-400 mb-4">Wave Arena</h1>
            <p className="text-white text-xl mb-2">Survive Endless Waves</p>
            <p className="text-gray-400 mb-2">WASD/Arrows: Move | Mouse: Aim & Shoot</p>
            <p className="text-yellow-400 mb-8">SPACE: Dash (kills enemies!) - 50 stamina</p>
            <button
              onClick={startGame}
              className="px-8 py-4 bg-cyan-500 hover:bg-cyan-600 text-white text-2xl font-bold rounded-lg transition"
            >
              START GAME
            </button>
            {highScore > 0 && (
              <p className="text-yellow-400 text-xl mt-4">High Score: {highScore}</p>
            )}
          </div>
        )}
        
        {showUpgrades && gameState === 'upgrade' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 bg-opacity-95 rounded-lg">
            <h2 className="text-4xl font-bold text-yellow-400 mb-2">WAVE {gameRef.current.wave} COMPLETE!</h2>
            <p className="text-white text-xl mb-6">Choose Your Upgrade</p>
            <div className="flex gap-4">
              {currentUpgrades.map(upgrade => (
                <button
                  key={upgrade.id}
                  onClick={() => {
                    gameRef.current.wave++;
                    gameRef.current.enemiesThisWave += 3;
                    gameRef.current.enemiesKilled = 0;
                    applyUpgrade(upgrade.id);
                  }}
                  className="w-48 p-4 bg-slate-800 hover:bg-slate-700 border-2 border-cyan-400 hover:border-yellow-400 rounded-lg transition flex flex-col items-center"
                >
                  <div className="text-4xl mb-2">{upgrade.icon}</div>
                  <h3 className="text-cyan-400 font-bold text-lg mb-2">{upgrade.name}</h3>
                  <p className="text-gray-300 text-sm text-center">{upgrade.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {gameState === 'gameover' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 bg-opacity-95 rounded-lg">
            <h2 className="text-5xl font-bold text-red-500 mb-4">GAME OVER</h2>
            <p className="text-white text-2xl mb-2">Final Score: {score}</p>
            <p className="text-cyan-400 text-xl mb-2">Wave Reached: {gameRef.current.wave}</p>
            <p className="text-yellow-400 text-xl mb-8">High Score: {highScore}</p>
            <button
              onClick={startGame}
              className="px-8 py-4 bg-cyan-500 hover:bg-cyan-600 text-white text-2xl font-bold rounded-lg transition"
            >
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>
      
      <div className="mt-4 text-gray-400 text-sm max-w-2xl text-center">
        <p>Controls</p>
        <p>-------------------------------------------------------------------</p>
        <p>| WASD : Movement | LMB : Shoot | Mouse : Aim | Space : Dash | </p>
        <p>-------------------------------------------------------------------</p>
        <p>Enemys</p>
        <p>--------------------------------------------------------</p>
        <p>| Red: 2 HP | Yellow (Fast): 1 HP | Purple (Tank): 5 HP |</p>
        <p>--------------------------------------------------------</p>
      </div>
    </div>
  );
};

export default ArenaShooter;
