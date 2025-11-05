import * as THREE from './node_modules/three/build/three.module.min.js';
import OrbitControls from './node_modules/three/examples/jsm/controls/OrbitControls.js';
import PointerLockControls from './node_modules/three/examples/jsm/controls/PointerLockControls.js';

// 将THREE对象设置为全局变量，以便其他脚本可以访问
window.THREE = THREE;

class SokobanGame {
    constructor() {
        this.init();
    }

    init() {
        // 游戏状态
        this.gameState = {
            currentLevel: 0,
            moves: 0,
            viewMode: 'firstPerson', // 'firstPerson' 或 'map'
            gameOver: false
        };

        // 关卡数据 - 10x10地图
        this.levels = [
            // 关卡1
            [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 2, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 3, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 4, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
            ],
            // 关卡2
            [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 2, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 3, 3, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 4, 4, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
            ],
            // 关卡3
            [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 2, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 3, 0, 3, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 4, 0, 4, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
            ]
        ];

        // 游戏对象
        this.player = null;
        this.boxes = [];
        this.targets = [];
        this.walls = [];

        // Three.js 组件
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.firstPersonControls = null;
        this.orbitControls = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // 键盘状态
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
            w: false,
            a: false,
            s: false,
            d: false
        };

        // 初始化场景
        this.initScene();
        this.initControls();
        this.loadLevel(0);
        this.initEventListeners();
        this.animate();

        // 初始化音效
        this.initSounds();
    }

    initScene() {
        // 创建场景
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);

        // 创建相机
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(5, 5, 5);

        // 创建渲染器
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game-canvas'), antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // 添加灯光
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 10);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);

        // 添加地面
        const groundGeometry = new THREE.PlaneGeometry(20, 20);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x90EE90 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
    }

    initControls() {
        // 轨道控制器（全局地图视角）
        this.orbitControls = new OrbitControls(this.camera, document.body);
        this.orbitControls.enableDamping = true;
        this.orbitControls.dampingFactor = 0.05;
        this.orbitControls.enableRotate = true;
        this.orbitControls.enableZoom = true;
        this.orbitControls.enablePan = true;
        this.orbitControls.target.set(5, 0, 5); // 指向地图中心
        this.orbitControls.update();

        // 第一人称控制器
        this.firstPersonControls = new PointerLockControls(this.camera);
        this.firstPersonControls.enableDamping = true;
        this.firstPersonControls.dampingFactor = 0.05;
        this.firstPersonControls.maxPolarAngle = Math.PI / 2.5; // 限制向上看的角度
        this.scene.add(this.firstPersonControls.getObject());

        // 默认启用第一人称视角
        this.switchViewMode('firstPerson');
    }

    initEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // 键盘事件
        document.addEventListener('keydown', (event) => {
            switch (event.key) {
                case 'w':
                case 'ArrowUp':
                    this.keys.up = true;
                    break;
                case 's':
                case 'ArrowDown':
                    this.keys.down = true;
                    break;
                case 'a':
                case 'ArrowLeft':
                    this.keys.left = true;
                    break;
                case 'd':
                case 'ArrowRight':
                    this.keys.right = true;
                    break;
            }
        });

        document.addEventListener('keyup', (event) => {
            switch (event.key) {
                case 'w':
                case 'ArrowUp':
                    this.keys.up = false;
                    break;
                case 's':
                case 'ArrowDown':
                    this.keys.down = false;
                    break;
                case 'a':
                case 'ArrowLeft':
                    this.keys.left = false;
                    break;
                case 'd':
                case 'ArrowRight':
                    this.keys.right = false;
                    break;
            }
        });

        // 鼠标事件
        document.addEventListener('mousemove', (event) => {
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });

        // 控制按钮事件
        document.getElementById('view-mode-btn').addEventListener('click', () => {
            this.switchViewMode(this.gameState.viewMode === 'firstPerson' ? 'map' : 'firstPerson');
        });

        document.getElementById('reset-btn').addEventListener('click', () => {
            this.resetLevel();
        });

        document.getElementById('level-select').addEventListener('change', (event) => {
            this.loadLevel(parseInt(event.target.value));
        });

        // 游戏结束 overlay 点击事件
        document.getElementById('game-overlay').addEventListener('click', () => {
            if (this.gameState.gameOver) {
                this.nextLevel();
            }
        });
    }

    initSounds() {
        this.sounds = {
            move: new Howl({
                src: ['https://cdn.free-stock-music.com/music/mp3/20180709104128_movement.mp3'],
                volume: 0.5
            }),
            push: new Howl({
                src: ['https://cdn.free-stock-music.com/music/mp3/20180709104128_push.mp3'],
                volume: 0.5
            }),
            success: new Howl({
                src: ['https://cdn.free-stock-music.com/music/mp3/20180709104128_success.mp3'],
                volume: 0.5
            })
        };
    }

    loadLevel(levelIndex) {
        // 清空场景中的游戏对象
        this.clearGameObjects();

        // 更新游戏状态
        this.gameState.currentLevel = levelIndex;
        this.gameState.moves = 0;
        this.gameState.gameOver = false;
        document.getElementById('level-display').textContent = `关卡 ${levelIndex + 1}`;
        document.getElementById('moves-display').textContent = `移动次数：0`;
        document.getElementById('game-overlay').classList.add('hidden');

        // 加载关卡数据
        const levelData = this.levels[levelIndex];
        if (!levelData) return;

        // 创建地图对象
        for (let z = 0; z < levelData.length; z++) {
            for (let x = 0; x < levelData[z].length; x++) {
                const cellType = levelData[z][x];
                const position = new THREE.Vector3(x, 0.5, z);

                switch (cellType) {
                    case 1: // 墙
                        this.createWall(position);
                        break;
                    case 2: // 玩家
                        this.createPlayer(position);
                        break;
                    case 3: // 箱子
                        this.createBox(position);
                        break;
                    case 4: // 目标位置
                        this.createTarget(position);
                        break;
                }
            }
        }

        // 更新相机位置
        if (this.gameState.viewMode === 'map') {
            this.orbitControls.target.set(5, 0, 5);
            this.camera.position.set(5, 15, 15);
            this.orbitControls.update();
        }
    }

    clearGameObjects() {
        // 移除玩家
        if (this.player) {
            this.scene.remove(this.player);
            this.player = null;
        }

        // 移除箱子
        this.boxes.forEach(box => {
            this.scene.remove(box);
        });
        this.boxes = [];

        // 移除目标
        this.targets.forEach(target => {
            this.scene.remove(target);
        });
        this.targets = [];

        // 移除墙
        this.walls.forEach(wall => {
            this.scene.remove(wall);
        });
        this.walls = [];
    }

    createPlayer(position) {
        // 创建更复杂的玩家模型 - 使用胶囊体
        const geometry = new THREE.CapsuleGeometry(0.4, 0.8, 8, 16);
        const material = new THREE.MeshLambertMaterial({ 
            color: 0x1E90FF,
            transparent: true,
            opacity: 0.9
        });
        this.player = new THREE.Mesh(geometry, material);
        this.player.position.copy(position);
        this.player.position.y += 0.4; // 调整位置使胶囊体底部在地面
        this.player.castShadow = true;
        this.player.receiveShadow = true;
        this.scene.add(this.player);

        // 添加头部
        const headGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0xFFDAB9 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.set(0, 0.8, 0);
        head.castShadow = true;
        head.receiveShadow = true;
        this.player.add(head);

        // 更新第一人称控制器的位置
        this.firstPersonControls.getObject().position.copy(position);
        this.firstPersonControls.getObject().position.y += 1.2; // 眼睛位置在头部
    }

    createWall(position) {
        // 创建墙
        const geometry = new THREE.BoxGeometry(1, 2, 1);
        const material = new THREE.MeshLambertMaterial({ 
            color: 0x8B4513,
            map: new THREE.TextureLoader().load('https://threejs.org/examples/textures/brick_bump.jpg'),
            bumpMap: new THREE.TextureLoader().load('https://threejs.org/examples/textures/brick_bump.jpg'),
            bumpScale: 0.1
        });
        const wall = new THREE.Mesh(geometry, material);
        wall.position.copy(position);
        wall.position.y = 1; // 墙的底部在地面
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.scene.add(wall);
        this.walls.push(wall);
    }

    createBox(position) {
        // 创建箱子
        const geometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const material = new THREE.MeshLambertMaterial({ 
            color: 0xFFA500,
            map: new THREE.TextureLoader().load('https://threejs.org/examples/textures/crate.gif'),
            bumpMap: new THREE.TextureLoader().load('https://threejs.org/examples/textures/crate.gif'),
            bumpScale: 0.1
        });
        const box = new THREE.Mesh(geometry, material);
        box.position.copy(position);
        box.castShadow = true;
        box.receiveShadow = true;
        this.scene.add(box);
        this.boxes.push(box);
    }

    createTarget(position) {
        // 创建目标位置 - 使用圆环几何体
        const geometry = new THREE.TorusGeometry(0.4, 0.1, 16, 32);
        const material = new THREE.MeshLambertMaterial({ color: 0xFF0000 });
        const target = new THREE.Mesh(geometry, material);
        target.position.copy(position);
        target.position.y = 0.05; // 稍微高于地面
        target.rotation.x = -Math.PI / 2;
        target.castShadow = true;
        target.receiveShadow = true;
        this.scene.add(target);
        this.targets.push(target);
    }

    switchViewMode(mode) {
        this.gameState.viewMode = mode;
        const viewModeBtn = document.getElementById('view-mode-btn');

        if (mode === 'firstPerson') {
            // 启用第一人称控制器，禁用轨道控制器
            this.firstPersonControls.enabled = true;
            this.orbitControls.enabled = false;
            viewModeBtn.textContent = '全局地图视角';
            viewModeBtn.classList.add('active');
            
            // 锁定鼠标
            this.firstPersonControls.lock();
        } else {
            // 启用轨道控制器，禁用第一人称控制器
            this.firstPersonControls.enabled = false;
            this.orbitControls.enabled = true;
            viewModeBtn.textContent = '第一人称视角';
            viewModeBtn.classList.remove('active');
            
            // 解锁鼠标
            this.firstPersonControls.unlock();
        }
    }

    resetLevel() {
        this.loadLevel(this.gameState.currentLevel);
    }

    nextLevel() {
        const nextLevel = this.gameState.currentLevel + 1;
        if (nextLevel < this.levels.length) {
            this.loadLevel(nextLevel);
            document.getElementById('level-select').value = nextLevel;
        } else {
            // 所有关卡完成
            alert('恭喜你完成了所有关卡！');
            this.loadLevel(0);
            document.getElementById('level-select').value = 0;
        }
    }

    updatePlayerPosition() {
        if (this.gameState.viewMode !== 'firstPerson' || this.gameState.gameOver) return;

        const moveSpeed = 0.15;
        const direction = new THREE.Vector3();
        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();

        // 获取相机的方向
        this.camera.getWorldDirection(forward);
        right.crossVectors(this.camera.up, forward).normalize();

        // 基于键盘输入计算移动方向
        if (this.keys.up || this.keys.w) {
            direction.add(forward);
        }
        if (this.keys.down || this.keys.s) {
            direction.sub(forward);
        }
        if (this.keys.left || this.keys.a) {
            direction.sub(right);
        }
        if (this.keys.right || this.keys.d) {
            direction.add(right);
        }

        if (direction.length() > 0) {
            direction.normalize();
            
            // 计算新位置
            const newPosition = this.player.position.clone().add(direction.multiplyScalar(moveSpeed));
            
            // 检查碰撞
            if (this.checkCollision(newPosition, this.player.scale.x / 2)) {
                return;
            }
            
            // 检查是否推动箱子
            const pushDirection = direction.clone().normalize();
            const boxPosition = this.player.position.clone().add(pushDirection);
            const box = this.getBoxAtPosition(boxPosition);
            
            if (box) {
                // 检查箱子前面是否有障碍物
                const boxNewPosition = boxPosition.clone().add(pushDirection);
                if (this.checkCollision(boxNewPosition, box.scale.x / 2) || this.getBoxAtPosition(boxNewPosition)) {
                    return;
                }
                
                // 推动箱子
                box.position.copy(boxNewPosition);
                this.sounds.push.play();
            }
            
            // 更新玩家位置
            this.player.position.copy(newPosition);
            this.firstPersonControls.getObject().position.copy(newPosition);
            this.firstPersonControls.getObject().position.y += 0.8; // 眼睛位置在头部
            
            // 增加移动次数
            this.gameState.moves++;
            document.getElementById('moves-display').textContent = `移动次数：${this.gameState.moves}`;
            
            // 播放移动音效
            this.sounds.move.play();
            
            // 检查游戏是否胜利
            this.checkGameOver();
        }
    }

    checkCollision(position, radius) {
        // 检查与墙的碰撞
        for (let i = 0; i < this.walls.length; i++) {
            const wall = this.walls[i];
            const wallHalfSize = wall.scale.x / 2;
            
            if (position.x >= wall.position.x - wallHalfSize &&
                position.x <= wall.position.x + wallHalfSize &&
                position.z >= wall.position.z - wallHalfSize &&
                position.z <= wall.position.z + wallHalfSize) {
                return true;
            }
        }
        
        // 检查边界
        if (position.x < 0.5 || position.x > 9.5 || position.z < 0.5 || position.z > 9.5) {
            return true;
        }
        
        return false;
    }

    getBoxAtPosition(position) {
        // 检查指定位置是否有箱子
        for (let i = 0; i < this.boxes.length; i++) {
            const box = this.boxes[i];
            const boxHalfSize = box.scale.x / 2;
            
            if (Math.abs(position.x - box.position.x) < boxHalfSize &&
                Math.abs(position.z - box.position.z) < boxHalfSize) {
                return box;
            }
        }
        
        return null;
    }

    checkGameOver() {
        // 检查所有箱子是否都在目标位置上
        let allBoxesOnTarget = true;
        
        this.boxes.forEach(box => {
            let isOnTarget = false;
            
            this.targets.forEach(target => {
                if (Math.abs(box.position.x - target.position.x) < 0.5 &&
                    Math.abs(box.position.z - target.position.z) < 0.5) {
                    isOnTarget = true;
                }
            });
            
            if (!isOnTarget) {
                allBoxesOnTarget = false;
            }
        });
        
        if (allBoxesOnTarget && !this.gameState.gameOver) {
            this.gameState.gameOver = true;
            this.sounds.success.play();
            document.getElementById('game-overlay').classList.remove('hidden');
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        // 更新控制器
        if (this.firstPersonControls.enabled) {
            this.firstPersonControls.update();
        }
        
        if (this.orbitControls.enabled) {
            this.orbitControls.update();
        }
        
        // 更新玩家位置
        this.updatePlayerPosition();
        
        // 渲染场景
        this.renderer.render(this.scene, this.camera);
    }
}

// 初始化游戏
const game = new SokobanGame();