const book = document.querySelector("#book");
const prevBtn = document.querySelector("#prevBtn");
const nextBtn = document.querySelector("#nextBtn");
const markBtn = document.querySelector("#markBtn");
const sideMenu = document.querySelector("#sideMenu");
const menuBtn = document.querySelector("#menuBtn");
const pageCountInput = document.querySelector("#pageCountInput");
const applyPagesBtn = document.querySelector("#applyPagesBtn");
const coverColorInput = document.querySelector("#coverColorInput");
const coverImageInput = document.querySelector("#coverImageInput");
const removeImageBtn = document.querySelector("#removeImageBtn");
const bookmarkListUl = document.querySelector("#bookmarkList");

// Smartphone Elements
const localVideoPlayer = document.querySelector("#localVideoPlayer");
const localVideoInput = document.querySelector("#localVideoInput");
const phonePlaceholder = document.querySelector(".phone-placeholder");

let currentLocation = 1;
let totalPages = parseInt(localStorage.getItem('book_pages')) || 4;
let coverColor = localStorage.getItem('cover_color') || '#3d2b1f';
let coverImage = localStorage.getItem('cover_image') || null;
let bookmarks = JSON.parse(localStorage.getItem('book_bookmarks')) || [];
let bookTitle = localStorage.getItem('book_title') || 'O LIVRO';

function initBook() {
    book.innerHTML = "";
    const papersCount = (totalPages / 2) + 1;
    for (let i = 0; i <= papersCount; i++) {
        createPaper(i, papersCount);
    }
    currentLocation = 1;
    applyStyle();
    updateZIndices();
    renderBookmarks();
    updateButtons();
}

function createPaper(idx, total) {
    const paper = document.createElement("div");
    paper.className = "paper";
    paper.id = `p${idx}`;

    if (idx === 0) paper.classList.add("cover-front");
    if (idx === total) paper.classList.add("cover-back");

    const front = document.createElement("div");
    front.className = "front";

    const back = document.createElement("div");
    back.className = "back";

    if (idx === 0) {
        front.innerHTML = `<h1 id="bookTitle" contenteditable="true">${bookTitle}</h1><p>Clique para abrir</p>`;
        const titleEl = front.querySelector("#bookTitle");
        titleEl.oninput = () => { bookTitle = titleEl.innerText; localStorage.setItem('book_title', bookTitle); };
        titleEl.onclick = e => e.stopPropagation();
    } else if (idx === total) {
        back.innerHTML = `<h2>FINIS</h2>`;
    } else {
        const p1Num = (idx - 1) * 2 + 1;
        const p2Num = (idx - 1) * 2 + 2;

        front.innerHTML = `
            <div class="page-content" contenteditable="true" data-page="${p1Num}">${localStorage.getItem('p_' + p1Num) || ''}</div>
            <div class="page-num">${p1Num}</div>
        `;
        back.innerHTML = `
            <div class="page-content" contenteditable="true" data-page="${p2Num}">${localStorage.getItem('p_' + p2Num) || ''}</div>
            <div class="page-num">${p2Num}</div>
        `;

        [front, back].forEach(side => {
            const area = side.querySelector('.page-content');
            area.oninput = () => localStorage.setItem('p_' + area.dataset.page, area.innerHTML);
            area.onclick = e => e.stopPropagation();
        });
    }

    paper.appendChild(front);
    paper.appendChild(back);

    paper.onclick = () => {
        if (paper.classList.contains('flipped')) {
            if (currentLocation === idx + 1) goPrev();
        } else {
            if (currentLocation === idx) goNext();
        }
    };

    book.appendChild(paper);
}

function updateZIndices() {
    const papers = document.querySelectorAll(".paper");
    papers.forEach((p, idx) => {
        if (p.classList.contains("flipped")) {
            p.style.zIndex = 20 + idx;
        } else {
            p.style.zIndex = 20 + papers.length - idx;
        }
    });
}

function goNext() {
    const papers = document.querySelectorAll(".paper");
    if (currentLocation <= papers.length) {
        document.querySelector(`#p${currentLocation - 1}`).classList.add("flipped");
        currentLocation++;
        updateZIndices();
        updateButtons();
    }
}

function goPrev() {
    if (currentLocation > 1) {
        currentLocation--;
        document.querySelector(`#p${currentLocation - 1}`).classList.remove("flipped");
        updateZIndices();
        updateButtons();
    }
}

function updateButtons() {
    const papers = document.querySelectorAll(".paper");
    prevBtn.disabled = currentLocation === 1;
    nextBtn.disabled = currentLocation > papers.length;
}

function applyStyle() {
    document.documentElement.style.setProperty('--cover-color', coverColor);
    const frontSide = document.querySelector(".cover-front .front");
    if (frontSide) {
        if (coverImage) frontSide.style.backgroundImage = `url(${coverImage}), var(--leather-tex)`;
        else frontSide.style.backgroundImage = `var(--leather-tex)`;
    }
}

// Sidebar logic
menuBtn.onclick = () => sideMenu.classList.toggle("active");

applyPagesBtn.onclick = () => {
    totalPages = parseInt(pageCountInput.value);
    localStorage.setItem('book_pages', totalPages);
    initBook();
};

coverColorInput.oninput = (e) => {
    coverColor = e.target.value;
    localStorage.setItem('cover_color', coverColor);
    applyStyle();
};

coverImageInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (f) => {
            coverImage = f.target.result;
            try { localStorage.setItem('cover_image', coverImage); } catch (e) { alert("Imagem muito grande!"); }
            applyStyle();
        };
        reader.readAsDataURL(file);
    }
};

removeImageBtn.onclick = () => {
    coverImage = null;
    localStorage.removeItem('cover_image');
    applyStyle();
};

// Bookmarks logic
markBtn.onclick = () => {
    if (currentLocation <= 1) return;
    const pNum = (currentLocation - 2) * 2 + 1;
    if (!bookmarks.includes(pNum)) {
        bookmarks.push(pNum);
        localStorage.setItem('book_bookmarks', JSON.stringify(bookmarks));
        renderBookmarks();
    }
};

function renderBookmarks() {
    bookmarkListUl.innerHTML = "";
    bookmarks.forEach(p => {
        const li = document.createElement("li");
        li.style.cursor = "pointer";
        li.innerHTML = `Página ${p} <span style="color:red; float:right;">×</span>`;
        li.onclick = (e) => {
            if (e.target.tagName === "SPAN") {
                bookmarks = bookmarks.filter(b => b !== p);
                localStorage.setItem('book_bookmarks', JSON.stringify(bookmarks));
                renderBookmarks();
            } else {
                jumpTo(p);
            }
        };
        bookmarkListUl.appendChild(li);
    });
    renderBookmarkVisuals();
}

function renderBookmarkVisuals() {
    document.querySelectorAll('.bookmark-ribbon').forEach(r => r.remove());
    bookmarks.forEach(p => {
        const paperIdx = Math.floor((p - 1) / 2) + 1;
        const isOdd = p % 2 !== 0;
        const targetPaper = document.querySelector(`#p${paperIdx}`);
        if (targetPaper) {
            const side = isOdd ? targetPaper.querySelector('.front') : targetPaper.querySelector('.back');
            const ribbon = document.createElement('div');
            ribbon.className = 'bookmark-ribbon';
            side.appendChild(ribbon);
        }
    });
}

function jumpTo(p) {
    const targetIdx = Math.floor((p - 1) / 2) + 2;
    const interval = setInterval(() => {
        if (currentLocation < targetIdx) goNext();
        else if (currentLocation > targetIdx) goPrev();
        else clearInterval(interval);
    }, 150);
}

// Smartphone logic (Only Local)
const removeVideoBtn = document.querySelector("#removeVideoBtn");

localVideoInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        localVideoPlayer.src = url;
        localVideoPlayer.style.display = "block";
        phonePlaceholder.style.display = "none";
        localVideoPlayer.play();
    }
};

removeVideoBtn.onclick = () => {
    localVideoPlayer.pause();
    localVideoPlayer.src = "";
    localVideoPlayer.style.display = "none";
    phonePlaceholder.style.display = "block";
    localVideoInput.value = ""; // Clear input
};

// Notepad logic
const notepadArea = document.querySelector("#notepadArea");
notepadArea.value = localStorage.getItem('quick_notes') || '';
notepadArea.oninput = () => localStorage.setItem('quick_notes', notepadArea.value);

// Start
initBook();
nextBtn.onclick = goNext;
prevBtn.onclick = goPrev;
