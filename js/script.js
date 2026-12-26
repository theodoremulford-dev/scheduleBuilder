document.querySelectorAll('.slot').forEach(slot => {
    slot.dataset.dragSnapTarget="true";
    slot.dataset.slotFull="false";
});

window.setInterval(() => { //ticking function
    processSlidingTiles();
}, 16);

const allSnapCoords = []; //[[x,y,slotElem]...]
const draggableAreaDiv = document.getElementById("window");
const draggableAreaRect = draggableAreaDiv.getBoundingClientRect();
let dragObj = null;
let dragging = false;
let dragObjStartLeftVw = 0, dragObjStartTopVh = 0;
let dragMouseStartX = 0, dragMouseStartY = 0;
let dragObjRect = null;

function getGlobalOffsetTopVh(obj) {
    const originalObjStylePosition = obj.style.position;
    const originalObjStyleTop = obj.style.top;
    obj.style.position = "absolute";
    obj.style.top = 0;
    const objRect = obj.getBoundingClientRect()
    obj.style.position = originalObjStylePosition;
    obj.style.top = originalObjStyleTop;
    return convPxToVh(objRect.top);
}

function getGlobalOffsetLeftVw(obj) {
    const originalObjStylePosition = obj.style.position;
    const originalObjStyleLeft = obj.style.left;
    obj.style.position = "absolute";
    obj.style.left = 0;
    const objRect = obj.getBoundingClientRect()
    obj.style.position = originalObjStylePosition;
    obj.style.left = originalObjStyleLeft;
    return convPxToVw(objRect.left);
}

function convPxToVw(pxVal) { return (100 * pxVal) / window.innerWidth; }
function convPxToVh(pxVal) { return (100 * pxVal) / window.innerHeight; }
function convVwToPx(VwVal) { return (vw * window.innerWidth) / 100; }
function convVhToPx(VhVal) { return (vh * window.innerHeight) / 100; }

window.addEventListener('mousemove', (event) => {
    if (!dragging) return;
    dragMouseXDif = event.pageX - dragMouseStartX;
    dragMouseYDif = event.pageY - dragMouseStartY;
    dragObj.style.left = `${Math.max(
        convPxToVw(draggableAreaRect.left),
        Math.min(
            dragObjStartLeftVw + convPxToVw(dragMouseXDif) + convPxToVw(draggableAreaRect.left) - getGlobalOffsetLeftVw(dragObj),
            convPxToVw(window.innerWidth - dragObjRect.width) - getGlobalOffsetLeftVw(dragObj)
        )
    )}vw`;
    dragObj.style.top = `${Math.max(
        convPxToVh(draggableAreaRect.top),
        Math.min(
            dragObjStartTopVh + convPxToVh(dragMouseYDif) + convPxToVh(draggableAreaRect.top) - getGlobalOffsetTopVh(dragObj),
            convPxToVh(window.innerHeight - dragObjRect.height) - getGlobalOffsetTopVh(dragObj)
        )
    )}vh`;
});

document.addEventListener("mousedown", (event) => {
    const clickedObj = event.target;
    if (clickedObj.classList.contains("draggable")) {
        dragObj = clickedObj
    } else {
        return;
    }
    dragging = true;
    dragObj.style.zIndex = "1000";
    dragObjRect = dragObj.getBoundingClientRect();
    dragObjStartLeftVw = (100 * dragObjRect.left / window.innerWidth) || 0;
    dragObjStartTopVh = (100 * dragObjRect.top / window.innerHeight) || 0;
    dragMouseStartX = event.pageX;
    dragMouseStartY = event.pageY;
});

window.addEventListener("mouseup", (event) => {
    if (!dragging || !dragObj) return;
    dragging = false;
    const allSnapCoords = [];
    const allSnapTargets = document.querySelectorAll('[data-drag-snap-target="true"]');
    allSnapTargets.forEach(slotElem => {
        const elemStyles = window.getComputedStyle(slotElem);
        const rightBorderWidth = parseFloat(elemStyles.borderRightWidth);
        const slotRect = slotElem.getBoundingClientRect();
        const slotLeftVw = convPxToVw(slotRect.left);
        const slotTopVh = convPxToVh(slotRect.top);
        const slotWidthVw = convPxToVw(slotRect.width) + convPxToVh(rightBorderWidth) / 2;
        if (slotElem.dataset.slotCount !== undefined) {
            for (let i = 0; i < slotElem.dataset.slotCount; i++) {
                allSnapCoords.push([
                    slotLeftVw+ i * (slotWidthVw / slotElem.dataset.slotCount),
                    slotTopVh,
                    slotElem
                ]);
            }
        } else {
            allSnapCoords.push([slotLeftVw, slotTopVh, slotElem]);
        }
    });

    let originSlotCoords = null;
    for (const snapCoordSet of allSnapCoords) {
        if (Math.abs(snapCoordSet[0] - dragObjStartLeftVw) < .25 && Math.abs(snapCoordSet[1] - dragObjStartTopVh) < .5) {
            originSlotCoords = snapCoordSet;
            break;
        }
    }
    
    let snapped = false;
    dragObjRect = dragObj.getBoundingClientRect();
    for (let i = 0; i < allSnapCoords.length; i++) {
        const snapCoordSet = allSnapCoords[i]
        if (
            Math.abs(convPxToVw(dragObjRect.left) - snapCoordSet[0]) <= (convPxToVw(dragObjRect.width) / 2) &&
            Math.abs(convPxToVh(dragObjRect.top) - snapCoordSet[1]) <= (convPxToVh(dragObjRect.height) / 2)
        ) {
            dragObj.style.left = `${snapCoordSet[0] - getGlobalOffsetLeftVw(dragObj)}vw`;
            dragObj.style.top = `${snapCoordSet[1] - getGlobalOffsetTopVh(dragObj)}vh`;
            snapped = true;
            
            const landingSlotCoords = allSnapCoords[i];
            const objAtDestination = Array.from(document.querySelectorAll('.draggable')).find(elem => {
                    if (elem === dragObj) return false;
                    const elemRect = elem.getBoundingClientRect();
                    return Math.abs(convPxToVw(elemRect.left) - allSnapCoords[i][0]) < .25 && Math.abs(convPxToVh(elemRect.top) - allSnapCoords[i][1]) < .5;
            });
            if (objAtDestination) {
                objAtDestinationRect = objAtDestination.getBoundingClientRect() 
                new SlidingTile(
                    objAtDestination, 
                    convPxToVw(objAtDestinationRect.left), convPxToVh(objAtDestinationRect.top), 
                    dragObjStartLeftVw - getGlobalOffsetLeftVw(objAtDestination), dragObjStartTopVh - getGlobalOffsetTopVh(objAtDestination), 
                    20
                );
            } else if (originSlotCoords[2] && originSlotCoords !== landingSlotCoords) { //originSlotCoords[2] is the slot element
                originSlotCoords[2].dataset.slotFull="false";
            }
            landingSlotCoords[2].dataset.slotFull = "true";
            break;
        }
    }
    if (!snapped) {
        dragObj.style.left = `${dragObjStartLeftVw}vw`;
        dragObj.style.top = `${dragObjStartTopVh}vh`;
    };
    dragMouseStartX = 0; dragMouseStartY = 0;
    dragObjStartLeftVw = 0; dragObjStartTopVh = 0;
    dragObj.style.zIndex = "";
    dragObj = null;
});

const slidingTileList = [];
class SlidingTile {
    constructor(tile, startX, startY, targetX, targetY, slideDuration) {
        this.tile = tile;
        this.startX = startX; this.startY = startY; //all coords in Vw/Vh
        this.targetX = targetX; this.targetY = targetY;
        this.tile.style.left = `${targetX}vw`; this.tile.style.top = `${targetY}vh`;
        this.tile.style.translate = `${startX - targetX}vw ${startY - targetY}vh`;
        this.slideFrame = 1; this.slideDuration = slideDuration; //in frames
        slidingTileList.push(this);
        Object.seal(this);
    }
}

function processSlidingTiles() { //called by the ticking function
    if (slidingTileList.length === 0) return;
    //console.log(`current frame: ${sTile.slideFrame}, slide duration: ${sTile.slideDuration}`);
    for (let i = slidingTileList.length - 1; i >= 0; i--) {
        let sTile = slidingTileList[i];
        sTile.tile.style.translate = 
            `${(sTile.startX + sTile.slideFrame * (sTile.targetX - sTile.startX) / sTile.slideDuration) - sTile.targetX}vw
             ${(sTile.startY + sTile.slideFrame * (sTile.targetY - sTile.startY) / sTile.slideDuration) - sTile.targetY}vh`;
        sTile.slideFrame++;
        if (sTile.slideFrame > sTile.slideDuration) {
            sTile.tile.style.translate ='0vw 0vh';
            slidingTileList.splice(i, 1);
        }
    }
}