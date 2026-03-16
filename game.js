// 遊戲狀態與收集到的知識
let inventory = [];
let currentState = 'start';
let typewriterTimeout = null;
let soundEnabled = true;

// 新增優化變數
let errorsCount = 0;
let isTyping = false;
let fullFormattedText = '';
let ambientOsc1 = null;
let ambientOsc2 = null;
let ambientGain = null;
let isBgmPlaying = false;

// Web Audio API Sound Synthesizer (保持不變)
let audioCtx;
function initAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playBGM() {
    if (!audioCtx) initAudio();
    if (ambientOsc1) return;

    ambientOsc1 = audioCtx.createOscillator();
    ambientOsc2 = audioCtx.createOscillator();
    ambientOsc1.type = 'sine';
    ambientOsc2.type = 'triangle';
    
    ambientGain = audioCtx.createGain();
    
    ambientOsc1.connect(ambientGain);
    ambientOsc2.connect(ambientGain);
    ambientGain.connect(audioCtx.destination);
    
    ambientOsc1.frequency.setValueAtTime(110, audioCtx.currentTime); // A2 低音
    ambientOsc2.frequency.setValueAtTime(111.5, audioCtx.currentTime); // 微微走音營造科技/懸疑感
    
    ambientGain.gain.setValueAtTime(0, audioCtx.currentTime);
    ambientGain.gain.linearRampToValueAtTime(0.04, audioCtx.currentTime + 2); // 淡入
    
    ambientOsc1.start();
    ambientOsc2.start();
    isBgmPlaying = true;
}

function stopBGM() {
    if (ambientOsc1 && audioCtx) {
        const now = audioCtx.currentTime;
        ambientGain.gain.linearRampToValueAtTime(0, now + 1); // 淡出
        ambientOsc1.stop(now + 1);
        ambientOsc2.stop(now + 1);
        setTimeout(() => {
            ambientOsc1 = null;
            ambientOsc2 = null;
        }, 1000);
    }
    isBgmPlaying = false;
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('sound-btn');
    const icon = document.getElementById('sound-icon');
    if(soundEnabled) {
        btn.classList.remove('muted');
        icon.className = 'fa-solid fa-volume-high';
        playSound('click');
        if (currentState !== 'start' && !isBgmPlaying) {
            playBGM();
        }
    } else {
        btn.classList.add('muted');
        icon.className = 'fa-solid fa-volume-xmark';
        stopBGM();
    }
}

function playSound(type) {
    if (!soundEnabled) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    
    switch(type) {
        case 'click':
            osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
            gainNode.gain.setValueAtTime(0.1, now); gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now); osc.stop(now + 0.1); break;
        case 'error':
            osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, now); osc.frequency.linearRampToValueAtTime(100, now + 0.3);
            gainNode.gain.setValueAtTime(0.2, now); gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3); break;
        case 'success':
            osc.type = 'square'; osc.frequency.setValueAtTime(400, now); osc.frequency.setValueAtTime(600, now + 0.1); osc.frequency.setValueAtTime(800, now + 0.2);
            gainNode.gain.setValueAtTime(0.1, now); gainNode.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now); osc.stop(now + 0.4); break;
        case 'item':
            osc.type = 'sine'; osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
            gainNode.gain.setValueAtTime(0.15, now); gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3); break;
    }
}

// Particle Effect System (保持不變)
function createParticles(x, y, color) {
    const container = document.getElementById('particles-container');
    for(let i=0; i<15; i++) {
        const p = document.createElement('div'); p.className = 'particle';
        p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.backgroundColor = color;
        p.style.width = Math.random() * 8 + 4 + 'px'; p.style.height = p.style.width;
        const tx = (Math.random() - 0.5) * 100; p.style.transform = `translate(${tx}px, 0)`;
        container.appendChild(p);
        setTimeout(() => p.remove(), 1500);
    }
}

// --- 劇本擴充至 12 個關卡 ---
const scenarios = {
    start: {
        chapter: "第零章：團結力量大",
        speaker: "資深員工",
        role: "外送員前輩",
        avatar: "fa-person-walking-luggage",
        text: "歡迎加入外送平台！最近公司又片面修改了外送費計算方式，大家賺的比以前少很多。我正在聯絡其他夥伴，你覺得單打獨鬥比較好，還是大家一起跟公司談？",
        hint: "想想勞動三權中的第一個權利是什麼？",
        options: [
            { text: "自認倒楣，多跑幾單來補貼就好。", next: "c0_isolation_fail", type: "bad" },
            { text: "加入大家！團結起來跟公司協商！", next: "c1_rights_init", type: "good",
              knowledge: "團結合力：面對強大的雇主，個別勞工力量微小，透過「團結」組成工會才能獲得對等的立場。" },
            { text: "直接去公司門口抗議，不理其他人。", next: "c0_isolation_fail", type: "bad" }
        ],
        progress: 10
    },
    c0_isolation_fail: {
        speaker: "勞動法導師", role: "法律精靈", avatar: "fa-user-shield",
        text: "【大危機】單打獨鬥很難改變現狀！如果只是自認倒楣，雇主可能會變本加厲；而無組織的衝動抗議，也難以取得法律保障或是具體的協商成果。記住：團結才是力量！",
        options: [{ text: "回到前輩身邊，加入團隊。", next: "start" }], progress: 10
    },
    
    c1_rights_init: {
        chapter: "第一章：認識勞動三權",
        speaker: "勞權顧問", role: "工會顧問", avatar: "fa-user-graduate",
        text: "太好了！在開始之前，你要先知道勞工的「勞動三權」：團結權、協商權、爭議權。你知道它們分別代表什麼嗎？",
        hint: "組成、談判、爭議行為，這就是勞動三法的精神喔！",
        options: [
            { text: "聽起來太複雜，我們直接去跟老闆吵架就好。", next: "c1_rights_fail", type: "bad" },
            { text: "團結（組織工會）、協商（集體談判）、爭議（如罷工）！", next: "c2_union_init", type: "good",
              knowledge: "勞動三權：包括「團結權」（組工會）、「協商權」（簽團體協約）及「爭議權」（合法罷工等）。" },
            { text: "權利就是只要我工作，老闆就要給我雙倍薪水。", next: "c1_rights_fail", type: "bad" }
        ],
        progress: 25
    },
    c1_rights_fail: {
        speaker: "勞動教育手冊", role: "法律條文", avatar: "fa-book-skull",
        text: "【嚴重吃虧】如果不清楚權利的範圍，就無法有效保障自己。勞動三權是憲法保障的基本權，透過《工會法》、《團體協約法》及《勞資爭議處理法》來落實。一定要記清楚這三大核心！",
        options: [{ text: "認真閱讀手冊，重新挑戰。", next: "c1_rights_init" }], progress: 25
    },

    c2_union_init: {
        chapter: "第二章：組織工會去",
        speaker: "工會發起人", role: "熱心夥伴", avatar: "fa-users",
        text: "我們要正式組成工會了！但你知道工會其實有分不同類型嗎？如果你在同一家大餐廳工作，跟如果在街頭到處跑的外送員，適合的工會類型可能不同喔。",
        hint: "工會分為企業、產業、職業三種類型！",
        options: [
            { text: "隨便加入一個名字好聽的工會就好。", next: "c2_union_fail", type: "bad" },
            { text: "知道！有「企業工會」、「產業工會」與「職業工會」！", next: "c3_bust_init", type: "good",
              knowledge: "工會類型：1.企業工會（同公司）、2.產業工會（同行業）、3.職業工會（具相同專長但分屬不同公司）。" },
            { text: "工會就是像同鄉會或聯誼會，沒什麼差別。", next: "c2_union_fail", type: "bad" }
        ],
        progress: 40
    },
    c2_union_fail: {
        speaker: "勞資專家", role: "職場警示", avatar: "fa-gavel",
        text: "【失敗】選錯工會類型可能會影響你的協商權力！例如，職業工會主要處理勞保業務，而企業或產業工會則較常參與實質的集體協約洽談。了解組織結構才能投效正確的資源！",
        options: [{ text: "研究工會法規，選對類型。", next: "c2_union_init" }], progress: 40
    },

    c3_bust_init: {
        chapter: "第三章：不當勞動行為",
        speaker: "公司總經理", role: "經營者", avatar: "fa-briefcase",
        text: "聽說你在搞工會？這會影響公司形象。如果你現在退出的話，我幫你升職加薪；要是執迷不悟，就等著被調職到偏遠地區，或者乾脆開除你！",
        hint: "雇主不能因為勞工參加工會而給予不利待遇，這是違法的！",
        options: [
            { text: "升職加薪真誘人，還是顧好自己吧。", next: "c3_bust_fail", type: "bad" },
            { text: "拒絕！這是「不當勞動行為」，我要向勞動部申請裁決！", next: "c4_agreement_init", type: "good",
              knowledge: "不當勞動行為：雇主不得因員工加入工會、擔任幹部或罷工，而給予降職、解雇等「不利待遇」。" },
            { text: "害怕報復，偷偷解散工會好了。", next: "c3_bust_fail", type: "bad" }
        ],
        progress: 55
    },
    c3_bust_fail: {
        speaker: "裁決員", role: "正義守護者", avatar: "fa-scale-balanced",
        text: "【被道德綁架】你被公司威脅了！雇主利用職位或利誘來阻礙工會運作，這在法律上稱為「不當勞動行為（Union Busting）」。你應該尋求工會與法規的保護，而不是屈服。一旦退讓，大家的未來就沒了！",
        options: [{ text: "拒絕誘惑，捍衛團結。", next: "c3_bust_init" }], progress: 55
    },

    c4_agreement_init: {
        chapter: "第四章：團體協約的威力",
        speaker: "工會理事長", role: "談判代表", avatar: "fa-bullhorn",
        text: "公司終於願意坐下來談了！我們要爭取比法律更優厚的條件，並把這些寫成「團體協約」。你知道團體協約對大家的效力嗎？",
        hint: "法律只是最低標準，團體協約可以更優厚！",
        options: [
            { text: "口頭答應就好，不用寫成正式合約。", next: "c4_agreement_fail", type: "bad" },
            { text: "團體協約效力優於個別勞動契約！且包含優於法律的保障！", next: "c5_strike_init", type: "good",
              knowledge: "團體協約：工會與雇主簽訂，效力優於個別勞約。例如：法律規定特休 3 天，協約可爭取為 5 天。" },
            { text: "這只是寫給政府看的，公司還是想扣錢就扣錢。", next: "c4_agreement_fail", type: "bad" }
        ],
        progress: 70
    },
    c4_agreement_fail: {
        speaker: "工會法務", role: "權益提醒", avatar: "fa-file-shield",
        text: "【合約無效】如果您不了解團體協約的法律效力，談判就只是浪費時間。團體協約一旦簽訂，對所屬會員具有法律強制作力。如果雇主違反協約，工會可以依法據理力爭！",
        options: [{ text: "重新確認談判目標。", next: "c4_agreement_init" }], progress: 70
    },

    c5_strike_init: {
        chapter: "第五章：勞資爭議與罷工",
        speaker: "媒體記者", role: "外部觀察者", avatar: "fa-microphone",
        text: "協商破裂了！大家在討論要進行「罷工」。網路上有很多批評聲浪說這會造成社會混亂。身為工會成員，你怎麼解釋罷工的目的？",
        hint: "罷工是爭取權益的「最後手段」，也是憲法保障的權利！",
        options: [
            { text: "罷工就是為了要錢，管他社會亂不亂。", next: "c5_strike_fail", type: "bad" },
            { text: "罷工是最後且合法的爭議手段，目的是促使雇主回到誠信協商！", next: "c6_democracy_init", type: "good",
              knowledge: "罷工：勞資爭議處理的最後手段。需經過調解不成立及工會會員投票通過才能合法進行。" },
            { text: "罷工是不理性的，我們還是乖乖回去工作吧。", next: "c5_strike_fail", type: "bad" }
        ],
        progress: 85
    },
    c5_strike_fail: {
        speaker: "社會評論員", role: "民意窗口", avatar: "fa-comments",
        text: "【錯失良機】罷工不是為了製造混亂，而是為了讓長年忽視勞工訴求的雇主重視問題。如果被汙名化且不加解釋，工會將失去大眾支持。記住勞權教材所說：罷工是勞工尊嚴的防線！",
        options: [{ text: "重新解釋罷工的價值。", next: "c5_strike_init" }], progress: 85
    },

    c6_democracy_init: {
        chapter: "第六章：職場民主進行式",
        speaker: "小組長", role: "同事", avatar: "fa-handshake-simple",
        text: "經過罷工與再協商，公司終於同意建立「勞資會議」制度，讓勞工代表能每月與經營者開會。你覺得這樣的制度有什麼意義？",
        hint: "勞資會議是推動「職場民主」的重要管道！",
        options: [
            { text: "沒意義，只是開會浪費時間，老闆還是說了算。", next: "c6_democracy_fail", type: "bad" },
            { text: "這是職場民主的體現，讓勞資雙方能有平等的對話機制！", next: "c11_success", type: "good",
              knowledge: "職場民主：透過勞資會議與工會運作，讓員工能參與決策，共同管理公司，讓職場更透明公平。" },
            { text: "只要能領錢就好，其他決策我都不感興趣。", next: "c6_democracy_fail", type: "bad" }
        ],
        progress: 95
    },
    c6_democracy_fail: {
        speaker: "勞動部專家", role: "法規小知識", avatar: "fa-user-check",
        text: "【眼光短淺】如果你不參與職場決策，就只能被動接受被決定的命運。勞資會議是法律強制規定的對話管道，是維護權益的常態性機制。不要輕易放棄發聲的權力！",
        options: [{ text: "投入職場民主的運作。", next: "c6_democracy_init" }], progress: 95
    },

    c11_success: {
        chapter: "通關：集體勞權大師！",
        speaker: "工會總聯盟主席", role: "官方認證", avatar: "fa-trophy",
        text: "恭喜！你了解了「團結、協商、爭議」的力量！從組織工會到爭位權，你已經掌握了讓職場更正義的秘密武器。雖然一個人的力量很小，但一群人的力量無窮！",
        hint: "太棒了！你已經具備維護集體權益的所有必備常識！",
        options: [
            { text: "重新遊玩，鞏固知識", next: "start", type: "good" }
        ],
        progress: 100
    }
};

// UI 更新函數
function updateInventoryUI() {
    const list = document.getElementById('inventory-list');
    list.innerHTML = '';
    if (inventory.length === 0) {
        list.innerHTML = `
            <li style="color: var(--text-muted); border-left: none; text-align: center; background: none; font-style: italic;">
                <i class="fa-solid fa-hourglass-start" style="margin-bottom: 5px; display: block; font-size: 1.5em; opacity: 0.5;"></i>
                尚未獲得知識...
            </li>`;
    } else {
        inventory.forEach((item, index) => {
            const li = document.createElement('li');
            li.innerHTML = `<strong><i class="fa-solid fa-scroll" style="color:var(--primary);"></i> 知識 ${index+1}：</strong><br>${item}`;
            list.appendChild(li);
        });
        // Scroll to top of inventory
        const invDiv = document.getElementById('knowledge-inventory');
        invDiv.scrollTop = 0;
    }
}

// --- 進度儲存與讀取 ---
function saveProgress() {
    const data = { currentState, inventory, errorsCount };
    localStorage.setItem('laborRightsSave', JSON.stringify(data));
}
function loadProgress() {
    const data = localStorage.getItem('laborRightsSave');
    if (data) {
        try {
            const parsed = JSON.parse(data);
            currentState = parsed.currentState || 'start';
            inventory = parsed.inventory || [];
            errorsCount = parsed.errorsCount || 0;
        } catch(e) {}
    }
}
function resetProgress() {
    if(confirm('確定要清除所有進度並重新開始嗎？')) {
        localStorage.removeItem('laborRightsSave');
        currentState = 'start';
        inventory = [];
        errorsCount = 0;
        updateUI();
    }
}

function typeWriter(text, element, speed = 25) {
    if (typewriterTimeout) clearTimeout(typewriterTimeout);
    let currentHTML = '';
    let i = 0;
    isTyping = true;
    fullFormattedText = text;
    
    function type() {
        if (i < text.length) {
            if (text.charAt(i) === '<') {
                while (i < text.length && text.charAt(i) !== '>') {
                    currentHTML += text.charAt(i);
                    i++;
                }
                currentHTML += '>';
                i++;
            } else {
                currentHTML += text.charAt(i);
                i++;
            }
            element.innerHTML = currentHTML;
            if(i % 3 === 0) playSound('click');
            typewriterTimeout = setTimeout(type, speed);
        } else {
            isTyping = false;
        }
    }
    type();
}

// 快轉對話
function skipTyping() {
    if (isTyping && fullFormattedText) {
        clearTimeout(typewriterTimeout);
        document.getElementById('dialog-text').innerHTML = fullFormattedText;
        isTyping = false;
        playSound('click');
    }
}

function showHint(text) {
    const bubble = document.getElementById('mascot-speech');
    const container = document.getElementById('mascot-speech-container');
    if(text) {
        bubble.innerText = text;
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function updateUI() {
    initAudio(); 
    const scene = scenarios[currentState];
    const dialogElem = document.getElementById('dialog-text');
    const optionsElem = document.getElementById('options-container');
    const chapterElem = document.getElementById('chapter-title');
    const charNameElem = document.getElementById('char-name');
    const charRoleElem = document.getElementById('char-role');
    const progressBar = document.getElementById('progress-bar');
    const charAvatarIcon = document.getElementById('avatar-icon');
    const card = document.getElementById('scenario-card');
    const mascotImg = document.getElementById('mascot-image');

    if (currentState === 'start') {
        inventory = [];
        errorsCount = 0;
        updateInventoryUI();
    }
    
    // 進入遊戲後自動播放音樂
    if (soundEnabled && !isBgmPlaying && currentState !== 'start') {
        playBGM();
    }

    charAvatarIcon.className = `fa-solid ${scene.avatar || 'fa-user'}`;
    
    // 結算畫面加入評價
    let textToDisplay = scene.text;
    if (currentState === 'c11_success' && !textToDisplay.includes('最終評價')) {
        let rank = '';
        let rankColor = '';
        if (errorsCount === 0) { rank = 'S級 團結防守大師'; rankColor = '#FFD700'; }
        else if (errorsCount <= 2) { rank = 'A級 集體協商菁英'; rankColor = '#C0C0C0'; }
        else if (errorsCount <= 5) { rank = 'B級 勞權防身新手'; rankColor = '#CD7F32'; }
        else { rank = 'C級 待磨練職場小白'; rankColor = '#ff6666'; }
        
        textToDisplay += `<br><br><span style="color: ${rankColor}; font-size: 1.15rem; font-weight: 800; display: block; padding: 12px; background: rgba(0,0,0,0.5); border-radius: 8px; border: 1px solid ${rankColor}; box-shadow: 0 0 15px ${rankColor}88; text-align: center;"><i class="fa-solid fa-trophy"></i> 最終評價：${rank} (失誤: ${errorsCount}次)</span>`;
    }

    // 特殊文字高亮 (粗體雙引號內的文字)
    let formattedText = textToDisplay.replace(/「(.*?)」/g, '<span class="highlight-text">「$1」</span>');
    typeWriter(formattedText, dialogElem);

    if (scene.chapter) chapterElem.innerText = scene.chapter;
    charNameElem.innerText = scene.speaker;
    charRoleElem.innerText = scene.role;
    progressBar.style.width = `${scene.progress}%`;

    // 顯示提示
    showHint(scene.hint || "");

    optionsElem.innerHTML = '';
    
    // 將選項隨機排序 (增加誘答力)
    const shuffledOptions = [...scene.options];
    if (scene.options.length > 1 && currentState !== 'c11_success') {
        for (let i = shuffledOptions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
        }
    }

    shuffledOptions.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span>${opt.text}</span> <i class="fa-solid fa-arrow-right"></i>`;
        
        btn.onmouseenter = () => playSound('click');

        btn.onclick = (e) => {
            if (isTyping) skipTyping(); // 若在打字中點擊選項，先完成快轉
            
            if (opt.type === 'bad') {
                errorsCount++;
                createParticles(e.clientX, e.clientY, 'var(--danger)');
                mascotImg.style.filter = "drop-shadow(0 0 20px var(--danger)) hue-rotate(90deg)"; // 錯誤時吉祥物變色
                setTimeout(()=> mascotImg.style.filter = "", 1000);
            } else {
                playSound('success');
                createParticles(e.clientX, e.clientY, 'var(--primary)');
                mascotImg.style.transform = "scale(1.2) rotate(-10deg)"; // 答對時跳躍
                setTimeout(()=> mascotImg.style.transform = "", 300);
            }

            if (opt.knowledge && !inventory.includes(opt.knowledge)) {
                inventory.push(opt.knowledge);
                updateInventoryUI();
                playSound('item');
                const invDiv = document.getElementById('knowledge-inventory');
                invDiv.classList.add('glow-pulse');
                const rect = invDiv.getBoundingClientRect();
                createParticles(rect.left + rect.width/2, rect.top + rect.height/2, 'var(--accent-neon)');
                setTimeout(() => invDiv.classList.remove('glow-pulse'), 1000);
            }
            currentState = opt.next;
            saveProgress(); // 新增：選項選擇後自動儲存進度
            updateUI();
        };
        optionsElem.appendChild(btn);
    });

    card.classList.remove('shake-effect', 'danger-glow', 'success-glow');
    void card.offsetWidth;

    if (scene.text.includes('【失敗】') || scene.text.includes('【大危機】') || scene.text.includes('【損失權益】') || scene.text.includes('【嚴重吃虧】') || scene.text.includes('【違法行為】') || scene.text.includes('【違法解僱】') || scene.text.includes('【被道德綁架】') || scene.text.includes('【合約無效】') || scene.text.includes('【錯失良機】')) {
        playSound('error');
        card.classList.add('danger-glow', 'shake-effect');
        charAvatarIcon.style.color = 'var(--danger)';
    } else if (scene.progress === 100) {
        playSound('success');
        card.classList.add('success-glow');
        createParticles(window.innerWidth/2, window.innerHeight/2, 'var(--success)');
        charAvatarIcon.style.color = 'var(--success)';
        showHint("太神啦！你全破了！");

        // 加入知識點複習功能
        const reviewBtn = document.createElement('button');
        reviewBtn.className = 'option-btn';
        reviewBtn.innerHTML = `<span><i class="fa-solid fa-layer-group"></i> 總複習字卡</span> <i class="fa-solid fa-arrow-right"></i>`;
        reviewBtn.style.marginTop = "1rem";
        reviewBtn.style.border = "2px solid var(--accent-neon)";
        reviewBtn.style.boxShadow = "0 0 15px rgba(0, 255, 255, 0.4)";
        reviewBtn.onmouseenter = () => playSound('item');
        reviewBtn.onclick = openReviewModal;
        optionsElem.appendChild(reviewBtn);

        // 加入證書功能
        const certBtn = document.createElement('button');
        certBtn.className = 'option-btn';
        certBtn.innerHTML = `<span><i class="fa-solid fa-award"></i> 下載結業證書</span> <i class="fa-solid fa-download"></i>`;
        certBtn.style.marginTop = "1rem";
        certBtn.style.border = "2px solid var(--warning)";
        certBtn.style.boxShadow = "0 0 15px rgba(245, 158, 11, 0.4)";
        certBtn.onmouseenter = () => playSound('item');
        certBtn.onclick = openCertificateModal;
        optionsElem.appendChild(certBtn);

    } else {
        charAvatarIcon.style.color = 'white';
        card.classList.add('active-effect');
        setTimeout(() => card.classList.remove('active-effect'), 500);
    }
}

// 知識點複習字卡邏輯
let currentReviewIndex = 0;

function openReviewModal() {
    if (inventory.length === 0) return;
    currentReviewIndex = 0;
    document.getElementById('review-modal').classList.remove('hidden');
    document.getElementById('review-close-btn').onclick = () => document.getElementById('review-modal').classList.add('hidden');
    
    document.getElementById('review-prev-btn').onclick = () => {
        if (currentReviewIndex > 0) {
            currentReviewIndex--;
            updateReviewCard();
            playSound('click');
        }
    };
    
    document.getElementById('review-next-btn').onclick = () => {
        if (currentReviewIndex < inventory.length - 1) {
            currentReviewIndex++;
            updateReviewCard();
            playSound('click');
        }
    };

    updateReviewCard();
}

function updateReviewCard() {
    const titleElem = document.getElementById('review-card-title');
    const contentElem = document.getElementById('review-card-content');
    const counterElem = document.getElementById('review-counter');
    const card = document.getElementById('review-card');

    // 播放動畫
    card.style.transform = 'scale(0.95)';
    setTimeout(() => card.style.transform = 'scale(1)', 150);

    let parts = inventory[currentReviewIndex].split('：');
    if (parts.length > 1) {
        titleElem.innerText = `知識 ${currentReviewIndex + 1}：` + parts[0];
        contentElem.innerText = parts.slice(1).join('：');
    } else {
        titleElem.innerText = `知識 ${currentReviewIndex + 1}：`;
        contentElem.innerText = inventory[currentReviewIndex];
    }
    
    counterElem.innerText = `${currentReviewIndex + 1} / ${inventory.length}`;
    
    // 更新按鈕狀態
    document.getElementById('review-prev-btn').style.opacity = currentReviewIndex === 0 ? "0.3" : "1";
    document.getElementById('review-next-btn').style.opacity = currentReviewIndex === inventory.length - 1 ? "0.3" : "1";
}

function openCertificateModal() {
    const modal = document.getElementById('cert-modal');
    modal.classList.remove('hidden');
    document.getElementById('cert-name-input').focus();
    
    document.getElementById('cert-cancel-btn').onclick = closeCertificateModal;
    document.getElementById('cert-confirm-btn').onclick = () => {
        let userName = document.getElementById('cert-name-input').value.trim();
        if (!userName) userName = "勞權小尖兵";
        closeCertificateModal();
        doGenerateCertificate(userName);
    };
}

function closeCertificateModal() {
    document.getElementById('cert-modal').classList.add('hidden');
}

function doGenerateCertificate(userName) {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');

    // 繪製背景 (賽博龐克風格)
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#051012');
    gradient.addColorStop(1, '#0d282e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 繪製邊框
    ctx.strokeStyle = '#ff9f00';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.strokeStyle = '#00ffd5';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

    // 標題
    ctx.fillStyle = '#00ffd5';
    ctx.font = 'bold 36px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#00ffd5';
    ctx.shadowBlur = 20;
    ctx.fillText('國中集體勞動權益結業證書', canvas.width / 2, 120);
    ctx.shadowBlur = 0; // 重置陰影

    // 內文
    ctx.fillStyle = '#ffffff';
    ctx.font = '30px "Noto Sans TC", sans-serif';
    ctx.fillText(`茲證明`, canvas.width / 2, 220);
    
    ctx.fillStyle = '#ff9f00';
    ctx.font = 'bold 45px "Noto Sans TC", sans-serif';
    ctx.fillText(userName, canvas.width / 2, 300);

    ctx.fillStyle = '#e0e0e0';
    ctx.font = '24px "Noto Sans TC", sans-serif';
    ctx.fillText('已成功通過「國中集體勞動權益冒險」所有考驗', canvas.width / 2, 380);
    ctx.fillText('具備了卓越的集體勞動法律知識與團結議價能力。', canvas.width / 2, 430);

    // 底部資訊
    ctx.fillStyle = '#8c9bb0';
    ctx.font = '18px "Noto Sans TC", sans-serif';
    const date = new Date();
    ctx.fillText(`頒發日期：${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`, canvas.width / 2, 520);
    ctx.fillText('Copyright © Liyuchiutiger Gongminshen', canvas.width / 2, 550);

    // 下載圖片
    const link = document.createElement('a');
    link.download = `國中個體勞權證書_${userName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    playSound('success');
}

// 拖曳吉祥物邏輯 (保持不變)
const mascot = document.getElementById('mascot-container');
let isDragging = false;
let startX, startY, initialLeft, initialTop;

mascot.addEventListener('mousedown', (e) => {
    isDragging = true; startX = e.clientX; startY = e.clientY;
    initialLeft = mascot.offsetLeft; initialTop = mascot.offsetTop;
    mascot.style.transition = 'none'; playSound('item'); e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    mascot.style.left = `${initialLeft + (e.clientX - startX)}px`;
    mascot.style.top = `${initialTop + (e.clientY - startY)}px`;
    mascot.style.bottom = 'auto'; mascot.style.right = 'auto';
});

document.addEventListener('mouseup', () => { if (isDragging) { isDragging = false; playSound('click'); } });

// Touch support
mascot.addEventListener('touchstart', (e) => {
    isDragging = true; const touch = e.touches[0];
    startX = touch.clientX; startY = touch.clientY;
    initialLeft = mascot.offsetLeft; initialTop = mascot.offsetTop;
    mascot.style.transition = 'none'; playSound('item');
}, { passive: false });

document.addEventListener('touchmove', (e) => {
    if (!isDragging) return; const touch = e.touches[0];
    mascot.style.left = `${initialLeft + (touch.clientX - startX)}px`;
    mascot.style.top = `${initialTop + (touch.clientY - startY)}px`;
    mascot.style.bottom = 'auto'; mascot.style.right = 'auto'; e.preventDefault();
}, { passive: false });

document.addEventListener('touchend', () => { isDragging = false; playSound('click'); });

// 加入畫面點擊快轉與鍵盤支援 (1, 2, Space)
const scenarioCard = document.getElementById('scenario-card');
if (scenarioCard) {
    scenarioCard.addEventListener('click', (e) => {
        // 確保點擊的不是按鈕或連結
        if (!e.target.closest('.option-btn') && !e.target.closest('button')) {
            skipTyping();
        }
    });
}

document.addEventListener('keydown', (e) => {
    // 忽略在輸入框內的按鍵
    if(e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (isTyping) {
            skipTyping();
        } else {
            // 如果只有一個選項按鈕(例如失敗時的重試，或是大結局)，直接點擊
            const opts = document.querySelectorAll('#options-container .option-btn');
            // 排除複習字卡跟證書按鈕
            if(opts.length === 1 && !opts[0].innerHTML.includes('fa-layer-group') && !opts[0].innerHTML.includes('fa-award')) {
                opts[0].click();
            }
        }
    }
    else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        const opts = document.querySelectorAll('#options-container .option-btn');
        if(opts.length >= 1) {
            if(isTyping) skipTyping();
            opts[0].click();
        }
    }
    else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        const opts = document.querySelectorAll('#options-container .option-btn');
        if(opts.length >= 2) {
            if(isTyping) skipTyping();
            opts[1].click();
        }
    }
});

window.onload = () => {
    loadProgress();
    updateUI();
};