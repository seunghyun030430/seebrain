---
type: source
updated: 2026-04-17
last_confirmed: 2026-04-20
confidence: 0.95
sources_count: 0
relations:
  uses: []
tags: [urls, licensing]
---

# External Data Sources

SeeBrain의 해부학 데이터는 아래 공개 소스에서 한 번 받아 `tmp/`에 캐시. 빌드 파이프라인은 `tmp/` 캐시만 소비 — 런타임 네트워크 의존성 없음.

## fsaverage6 (피질 메쉬 + sulc/curv 스칼라) {#fsaverage6}

- **직링크**: `https://osf.io/jzxyr/download`
- **출처**: OSF(Open Science Framework) — nilearn 프로젝트가 `fetch_surf_fsaverage('fsaverage6')`에서 사용하는 동일 미러
- **검증 링크**: [nilearn 소스 코드](https://raw.githubusercontent.com/nilearn/nilearn/main/nilearn/datasets/struct.py) — `_fetch_surf_fsaverage` 함수 내 URL 맵 확인
- **파일명**: `fsaverage6.tar.gz` (8.4 MB) → 해제 시 18개 `*.gii.gz`
- **포함 표면**: pial, white, inflated, sphere, flat (각 좌/우)
- **포함 스칼라**: sulc, curv, area, thick (각 좌/우)
- **우리가 쓰는 파일**: `pial_left/right`, `white_left/right`, `sulc_left/right`
- **라이선스**: FreeSurfer — 비상업 연구/교육 자유 사용. 상업 이용 시 [FreeSurfer License](https://surfer.nmr.mgh.harvard.edu/fswiki/License) 재확인

```bash
curl -L -o tmp/fsaverage6.tar.gz https://osf.io/jzxyr/download
mkdir -p tmp/fsaverage6 && tar -xzf tmp/fsaverage6.tar.gz -C tmp/fsaverage6
```

## Desikan-Killiany Annotations {#dk-annotations}

- **좌반구**: `https://raw.githubusercontent.com/ThomasYeoLab/CBIG/master/stable_projects/brain_parcellation/Schaefer2018_LocalGlobal/Parcellations/FreeSurfer5.3/fsaverage6/label/lh.aparc.annot`
- **우반구**: `https://raw.githubusercontent.com/ThomasYeoLab/CBIG/master/stable_projects/brain_parcellation/Schaefer2018_LocalGlobal/Parcellations/FreeSurfer5.3/fsaverage6/label/rh.aparc.annot`
- **출처**: Thomas Yeo Lab의 CBIG GitHub 저장소. fsaverage6용으로 FreeSurfer에서 재샘플된 DK annot이 포함
- **파일 크기**: 각 ~330 KB
- **라이선스**: CBIG MIT-like (Schaefer2018 라이선스 — 연구·교육 자유 사용)

```bash
curl -L -o tmp/lh.aparc.annot https://raw.githubusercontent.com/ThomasYeoLab/CBIG/master/stable_projects/brain_parcellation/Schaefer2018_LocalGlobal/Parcellations/FreeSurfer5.3/fsaverage6/label/lh.aparc.annot
curl -L -o tmp/rh.aparc.annot https://raw.githubusercontent.com/ThomasYeoLab/CBIG/master/stable_projects/brain_parcellation/Schaefer2018_LocalGlobal/Parcellations/FreeSurfer5.3/fsaverage6/label/rh.aparc.annot
```

## Brainstorm ICBM152_2023b {#brainstorm-icbm152}

- **직링크**: `https://neuroimage.usc.edu/bst/getupdate.php?t=ICBM152_2023b`
- **출처**: USC Neuroimage (Brainstorm 프로젝트 공식 배포)
- **파일명**: (서버가 지정) → 우리는 `tmp/icbm152.zip`으로 저장. 82 MB
- **해제 시 파일 수**: 28 (상세 [[icbm152-brainstorm|ICBM152 Brainstorm]] 참고)
- **우리가 쓰는 파일**: `tess_aseg.mat`, `subjectimage_T1.mat`
- **라이선스**: Brainstorm은 GPL v3. 소스 데이터(ICBM152 template)는 ICBM 152 Nonlinear 2009 Asymmetric 라이선스 — 비상업/학술 자유 사용, 상업은 요청 필요

```bash
curl -L -o tmp/icbm152.zip 'https://neuroimage.usc.edu/bst/getupdate.php?t=ICBM152_2023b'
mkdir -p tmp/icbm152 && unzip -q tmp/icbm152.zip -d tmp/icbm152
```

## 라이선스 체크리스트 요약

| 소스 | 비상업 OK | 상업 이용 |
|---|---|---|
| FreeSurfer fsaverage6 | ✅ | ⚠️ 라이선스 재확인 |
| CBIG DK annot | ✅ | ✅ (MIT-like) |
| Brainstorm software | ✅ | ⚠️ GPL v3 복제 조건 |
| ICBM152 template | ✅ | ⚠️ MNI 라이선스 |

상업 배포 전 각 소스의 현행 라이선스 재확인 필수. 의심스러우면 [OpenNeuro](https://openneuro.org/) 같은 CC-0 템플릿으로 대체 검토.

## 출처 사라짐에 대비

URL은 바뀔 수 있음. 대비:
- 각 파일의 SHA-256을 함께 저장하면 무결성 확인 가능 (TODO: `scripts/fetch-raw.sh`에 hash verify 추가)
- CBIG·Brainstorm은 미러링 고려 — 우리 CDN/프라이빗 저장소로 복제 가능 (라이선스상 대부분 허용)

## 관련 내부 페이지

- [[fsaverage6]]
- [[desikan-killiany-atlas|Desikan-Killiany Atlas]]
- [[icbm152-brainstorm|ICBM152 Brainstorm]]
- [[asset-pipeline|Asset Pipeline]]
