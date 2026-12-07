import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {highestUnlockedSpot} from "../../src/features/statistics/aggregate";
import {newProfile} from "../../src/storage/repository";
import {questions} from "../../src/features/typing/questions";
import {questionMeanings} from "../../src/features/typing/QuestionMeaning";
import {AssetManager} from "../../src/rendering/immersive/AssetManager";
import {DivingRig} from "../../src/rendering/immersive/DivingRig";

describe("assessment background and bilingual learning",()=>{
  it("selects the highest unlocked stage in configured order, regardless of stored flag order",()=>{
    const profile=newProfile("A","whale");
    expect(highestUnlockedSpot(profile)).toBe("pier");
    for(const spot of ["beach","rocks","diving","offshore","deep"] as const){
      profile.unlockedSpotIds=[spot,"pier"];expect(highestUnlockedSpot(profile)).toBe(spot);
    }
    profile.unlockedSpotIds=["deep","pier","rocks","offshore"];expect(highestUnlockedSpot(profile)).toBe("deep");
  });
  it("includes an original Japanese meaning for every English question and no unrelated IDs",()=>{
    const english=questions.filter(q=>q.levelId.startsWith("EN"));
    expect(Object.keys(questionMeanings).sort()).toEqual(english.map(q=>q.id).sort());
    for(const question of english){expect(questionMeanings[question.id],question.id).toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);}
    expect(questionMeanings["en1-001"]).toBe("ねこ");
    expect(questionMeanings["en6-extra-001"]).toBe("私は家族と浜辺へ行ったことがあります。");
  });
  it("creates a finite continuous forearm and five gripping digits that move with the spear",()=>{
    const assets=new AssetManager();
    try {
      const rig=new DivingRig(assets),arm=rig.root.getObjectByName("diving-right-forearm-and-palm") as THREE.Mesh;
      const positions=arm.geometry.getAttribute("position");
      for(let i=0;i<positions.count;i++){expect(Number.isFinite(positions.getX(i)+positions.getY(i)+positions.getZ(i))).toBe(true);}
      const normals=arm.geometry.getAttribute("normal"),wrist=new THREE.Vector3(.635,-.515,-.79);
      for(const j of [0,8,16,24]){const i=32*33+j;const radial=new THREE.Vector3().fromBufferAttribute(positions,i).sub(wrist),normal=new THREE.Vector3().fromBufferAttribute(normals,i);expect(radial.dot(normal)).toBeGreaterThan(0);}
      arm.geometry.computeBoundingBox();expect(arm.geometry.boundingBox!.max.y-arm.geometry.boundingBox!.min.y).toBeGreaterThan(.6);
      for(const name of ["diving-thumb",...Array.from({length:4},(_,i)=>`diving-finger-${i}`)])expect(rig.root.getObjectByName(name)).toBeDefined();
      const hand=rig.root.getObjectByName("diving-thumb")!,shaft=rig.root.getObjectByName("diving-spear-shaft")!;
      rig.root.updateMatrixWorld(true);const distance=hand.getWorldPosition(new THREE.Vector3()).distanceTo(shaft.getWorldPosition(new THREE.Vector3()));
      rig.root.position.z=-.55;rig.root.updateMatrixWorld(true);expect(hand.getWorldPosition(new THREE.Vector3()).distanceTo(shaft.getWorldPosition(new THREE.Vector3()))).toBeCloseTo(distance,8);
    } finally {assets.dispose();}
  });
});
