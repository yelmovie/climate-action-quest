# 이미지·소리·교육 내용 출처

## 도구·라이선스 검토 · 2026-10-21

| 도구·자료 | 쓰는 곳 | 확인한 내용 | 판정·남은 조치 |
|---|---|---|---|
| 사용자 제공 AI 이미지 23장 | 기존 배경·로고·캐릭터 | 원본 위치와 SHA256은 `docs/reference-review/file-move-manifest.csv`; 파일명·기존 자료에서 AI 생성 이미지로 분류 | **확인 필요**: 생성 계정·생성 당시 요금제·이용 약관·권리자의 상업 배포 권한을 파일만으로 증명할 수 없음. 권리자 확인 전 상업 납품 승인으로 취급하지 않음 |
| 새 생성 지도·학생·동행 캐릭터 | 지도 | 2026-10-21 내장 `image_gen` 도구로 생성, 원본·적용 파일 아래 기록 | 프롬프트는 `docs/IMAGE-PROMPTS.md`. 파일 생성 자체가 기존 제공 에셋의 권리 확인을 뜻하지 않음 |
| 공통 SVG 아이콘·앱 UI | 홈·이전·소리·설정·활동 | 프로젝트 코드에서 직접 제작; 외부 유료 아이콘·UI 키트 사용 안 함 | 코드 검수와 함께 확인 |
| Jua Regular 400 한글·라틴 WOFF2 | 전체 텍스트 | Google Fonts 공식 Jua 메타데이터와 SIL OFL 1.1 원문 확인; 로컬 파일의 내장 이름·버전·저작권도 확인 | **PASS**: 저작권·OFL 원문을 `assets/fonts/OFL.txt`로 함께 배포. 외부 CDN 요청 없음 |
| 배경음 2곡 (Suno 생성) | audio/bgm/main-theme.mp3 (첫 탭부터 홈·지도·활동 반복), audio/bgm/final-theme-lv.mp3 (엔딩·인증서, 지도 파이널 영상 대화상자) | 2026-11-17 사용자가 Suno로 생성해 제공. 프롬프트는 `_shared/music-prompts-10-16.html` | 원본은 references/suno 보관(Git 제외). 상업 이용 근거: 생성 당시 Suno Premier 유료 요금제(2026-11-18 사용자 확인). 기존 Web Audio 합성 배경음은 제거 |
| Pillow | 제공 이미지의 WebP 변환·셀 추출 | 로컬 제작 도구이며 학생 배포본에 라이브러리를 포함하지 않음 | `scripts/prepare-assets.py`로 재현. 배포용 이미지 이용 권리는 원본 권리와 별개로 생기지 않음 |
| 교육과정 원문 | 설정의 교사용 가이드·교육 설계 | 아래 공식 교육청 자료로 성취기준 확인 | 출처를 표시하며 학습효과 보증·성취기준 완전 달성 주장에 사용하지 않음 |

이 검토는 파일·코드의 출처 기록이며 법률 검토나 상업 이용 허락의 대체물이 아니다. 확인하지 않은 자료를 ‘라이선스 통과’로 표시하지 않는다. 현재 원본의 권리 확인 자료가 없으므로 **상업 납품 전 원본 권리 확인이 남아 있다.**

## 제공 이미지의 실제 파생 파일

원본은 모두 `references/`에 그대로 보존한다. WebP 변환은 시각 내용 변경 없이 압축했으며, 캐릭터 두 장은 시트를 시각 확인한 후 원래 크림 배경까지 포함하는 직사각형 셀로 잘랐다. 투명 스프라이트나 배경 제거 결과물이 아니다.

| 배포 파일 | 원본 | 용도 | 처리 |
|---|---|---|---|
| `assets/home.webp` | `references/backgrounds/chatgpt_generated_13.png` | 시작·작전실 | WebP, 1672×941 |
| `assets/city.webp` | `references/backgrounds/chatgpt_generated_14.png` | 도시 조사 | WebP, 1672×941 |
| `assets/coast.webp` | `references/backgrounds/chatgpt_generated_15.png` | 해수면 모형 실험 | WebP, 1672×941 |
| `_unused/art-superseded-20261224/record-run-bg.webp`(2026-12-24 화면에서 빠짐) | GPT 이미지(gpt-imagegen, 2026-12-22, `assets/concept-art/scene-observe-v2.webp` 참고, 글자 없음) | 증거 판독실 달리기 배경 | WebP, 1440×450 |
| `assets/bedroom.webp` | `references/backgrounds/chatgpt_generated_17.png` | 생활 선택 | WebP, 1672×941 |
| `assets/design.webp` | `references/backgrounds/chatgpt_generated_19.png` | 도시 설계 | WebP, 1672×941 |
| `assets/storm.webp` | `references/backgrounds/chatgpt_generated_20.png` | 기후 조건 시험 | WebP, 1672×941 |
| `assets/logo.webp` | `references/branding/chatgpt_generated_23.png` | 브랜딩 | WebP, 1672×941, 원본 배경 유지 |
| `assets/squirrel.webp` | `references/characters/chatgpt_generated_22.png` | 잎새 기록 포즈 | 원본 (0,320)~(220,579) 셀, 220×259 |
| `assets/ipsae-parrot.webp` | Codex 이미지 생성 | 잎새 앵무새 원화 · 타이틀과 활동 가이드 | 투명 WebP, 768×702 |
| `assets/ipsae-parrot-walk.webp` | Codex 이미지 생성 포즈 | 지도 동행의 옆·앞·뒤 움직임 | 투명 WebP, 224×150, 56×50 프레임 12개 |
| `assets/ipsae-parrot-talk.webp` | Codex 이미지 생성 포즈 | 잎새 대화의 기본·말하기 표정 | 투명 WebP, 1024×512, 512×512 프레임 2개 |
| `assets/otter.webp` | `references/characters/chatgpt_generated_22.png` | 물방울 안내 얼굴 | 원본 (838,805)~(986,938) 셀, 148×133 |

상세 바이트·원본 SHA256·처리 정보는 `docs/reference-review/prepared-assets.json`에서 확인한다. 제공 이미지 안의 도시·장면은 생성형 AI로 만든 교육용 가상 표현이다. 실제 도시나 특정 시점의 미래 피해 지도가 아니다.

## 이번 작업의 신규 생성 이미지

생성일: 2026-10-21. 생성 도구: Codex 내장 `image_gen` 도구. 외부 유료 스톡 자료나 별도 이미지 SDK를 사용하지 않았다. 최종 프롬프트·생성 목적·검수 메모는 `docs/IMAGE-PROMPTS.md`를 참조한다.

| 적용 파일 | 보존 원본 | 원본 규격 | 처리·용도 |
|---|---|---|---|
| `assets/village.webp` | `references/generated/village-map.png` | 1672×941 | WebP quality 92; 사선 시점 픽셀 연구마을 지도 |
| `assets/field-team.webp` | `references/generated/field-team.png` | 887×1774 RGBA, 4열×8행 | WebP quality 92(2026-11-19 lossless 1,164,360 → 526,166 bytes, 알파 오차 0·가중 PSNR 39.95dB); 학생 대원 위 4행·잎새 동행 아래 4행, 방향 down/left/right/up |

픽셀 지도와 시설 일러스트는 각각 지도/실내라는 다른 공간에서 사용한다. 스프라이트의 원본 픽셀 크기와 프레임 접지·잘림은 실제 지도 렌더에서 최종 확인한다.

## Jua 웹폰트

Google Fonts 배포판 **Jua Regular**, weight 400, Version 1.001을 사용한다. 기기에 한글 산세리프가 없는 브라우저에서도 동일한 글자를 표시하도록 두 WOFF2를 로컬에서 제공한다. 폰트 제작: Woowahan Brothers. 폰트 파일의 내장 저작권 표기: `Copyright 2018 The BM JUA Project Authors`.

- `assets/fonts/jua-korean-400.woff2` — 368,172 bytes
- `assets/fonts/jua-latin-400.woff2` — 16,620 bytes
- 복사 원본: 비교 프로젝트 `1udangtangtang/public/assets/fonts/`의 동일 파일. 이번 작업에서 폰트 바이너리를 수정하지 않았다.
- 공식 원문: [Google Fonts Jua OFL.txt](https://raw.githubusercontent.com/google/fonts/main/ofl/jua/OFL.txt), [Jua METADATA.pb](https://raw.githubusercontent.com/google/fonts/main/ofl/jua/METADATA.pb). 확인일 2026-10-21.
- SIL Open Font License 1.1은 저작권·라이선스를 동봉해 폰트를 소프트웨어에 포함·임베딩·재배포하는 것을 허용한다. 폰트 자체만 별도로 판매할 수 없다. 폰트 파일은 OFL을 유지하며 앱 자체 제작물 제한 문구의 대상이 아니다.
- 공식 라이선스 전체를 `assets/fonts/OFL.txt`로 동봉한다. 폰트 설치는 필요하지 않고 외부 서버로 요청하지 않는다.
- 2026-11-19: 현재 웹 화면은 Jua를 쓰지 않는다(본문 나눔스퀘어 네오, 제목 Climate Lab Title). 그래서 두 WOFF2는 `scripts/build.mjs`에서 웹 배포본에서 뺀다. 개념 영상은 `films/*/assets/fonts/`의 사본으로 렌더링한다. 원본 파일과 이 라이선스 기록은 그대로 둔다.

## 교육 내용 출처

확인일: 2026-10-21. 사용한 원문은 2022 개정 과학과의 [4과16-01], [4과16-02], [4과16-03]이다.

- 경기도교육청, 「2025학년도 초등학교 3~4학년 2학기 수업·평가 계획 예시 자료」, goe.go.kr. [확인한 PDF](https://www.goe.go.kr/resource/goe/na/bbs_2675/2025/07/f4c15fac-ae7b-46aa-8e16-b8d86b710d44.pdf)
- 전라남도교육청, 기후변화·생태교육 관련 성취기준 공개 자료, jne.go.kr. [확인한 PDF](https://www.jne.go.kr/upload/eco/na/bbs_530/ntt_5115332/doc_6587a4a4-4ca0-4604-a732-67d7608f344f1714a7100b38897.pdf)
- 경기도교육청, 「초등 깊이있는 수업 프레임워크 부록(3~4학년군)」, goe.go.kr. [확인한 PDF](https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202411110127574203.pdf)

게임의 비교 자료·수위·생활 지표·도시 위험 단계는 **가상 교육 모형의 상대 자료**다. 공식 기관이 발표한 실제 관측값이나 미래 예측 수치로 소개하지 않는다. 앱 화면의 자료 출처는 클릭 링크 없이 기관·자료명·도메인으로 모아 표시한다.

## 권리 표시

기획·제작: 옐샘 & ⓒ 아이스크림미디어. 실제 배포 플랫폼의 이용 조건은 해당 플랫폼 약관을 따른다.

앱의 자체 제작 화면·화면 캡처·일러스트·코드 합성음은 권리자의 허락 없이 복제·재배포·타 서비스 전용·상업적으로 이용할 수 없다. 사용자 제공 원본의 권리 귀속·상업 이용 범위는 별도 권리 확인을 따른다.

외부 공개자료의 저작권은 각 저작자·제공 기관에 있고 해당 기관의 이용 조건을 따른다. 이 앱의 자체 제작물 제한 문구가 외부 자료의 권리를 대신하거나 확대하지 않는다. 생성형 AI를 활용한 이미지가 포함되어 있다.


## 개념 영상·CC0 효과음 추가 · 2026-10-22

최초 개념 영상은 프로젝트에서 직접 작성한 SVG 모션을 sharp와 로컬 FFmpeg로 인코딩했다. 2026-10-28에는 아래 생성 일러스트를 SVG 프레임에 합성해 열 영상을 갱신했다. 생성 영상 서비스·Remotion·외부 영상 클립을 사용하지 않는다. 학생 배포본에는 인코딩 도구를 포함하지 않는다. 자막은 `src/concept-data.js`, 샷 설계는 `docs/CONCEPT-CLIPS.md`에 기록했다.

효과음은 [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds)의 1.0 공식 배포본이다. 공식 페이지와 ZIP 안의 License.txt에서 Creative Commons Zero(CC0)를 확인했다. 원문을 `assets/audio/Kenney-LICENSE.txt`로 동봉했다. 이 앱의 자체 제작물 제한 문구는 해당 CC0 효과음의 이용을 제한하지 않는다.

- 공식 ZIP: https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip
- 다운로드 확인일: 2026-10-22
- ZIP SHA256: `F2193D072726D6758A5F7871B2DCC54DCCE0D5C35C6F0A62F92549B327C81232`
- 원본 OGG를 MP3(44.1kHz, 모노, 96kbps)로 변환하고 loudnorm(I=-20, TP=-3, LRA=7)을 적용했다. 이름은 원본을 유지했다. 적용 파일 8개의 합계는 32,321 bytes다.

| 동작 | assets/audio/ 적용 파일 | 원본 |
|---|---|---|
| 선택 | click_003.mp3 | click_003.ogg |
| 기록 수집 | pluck_001.mp3 | pluck_001.ogg |
| 시설 배치 | drop_002.mp3 | drop_002.ogg |
| 연결 | confirmation_002.mp3 | confirmation_002.ogg |
| 완료 | confirmation_004.mp3 | confirmation_004.ogg |
| 캐릭터 힌트 | open_001.mp3 | open_001.ogg |
| 실험 | switch_004.mp3 | switch_004.ogg |
| 다시 생각하기 | pluck_002.mp3 | pluck_002.ogg |

배경음과 효과음은 독립적으로 끌 수 있다. (2026-11-17 갱신) 배경음은 Suno 2곡(위 표)이다. 개념 영상·인물 목소리가 나오는 동안 배경음은 멈추지 않고 1/4로 줄어들며, 설정·대화창 같은 대화상자 아래에서도 메인 테마가 계속 나온다. 탭이 숨겨지면 멈춘다. 효과음은 이후 코드 합성음으로 바뀌었다(아래). (2026-11-17 갱신) 설정의 **배경 음악 크기**는 배경음에만, **효과음 크기**는 효과음(합성음·지도 효과음 파일)에만 적용된다. 효과음 크기를 저장한 적 없는 기존 설정은 그때의 배경 음악 크기 값으로 시작한다.

## 주요 개념 일러스트 추가 · 2026-10-28

Codex 내장 `image_gen` 도구로 대상 그림 11장과 장면 그림 14장, 총 25장을 생성했다. 시설과 해안 장소는 각각 독립된 투명 배경 이미지이며, 생활·자원·기후 영향 장면은 상황별 배경이 있는 이미지다. 외부 스톡 사진이나 일러스트를 사용하지 않았다.

| 그림 묶음 | 내용·사용 위치 | 프롬프트 기록 |
|---|---|---|
| 시설 5장 | 도시숲·그늘 쉼터·빗물 저류지·안전 대피소·빗물 흡수 길. 도구 선택·도시 배치·기후 시험 | `docs/generated-prompts-core.json`, `docs/generated-prompts-facilities.json` |
| 해안 장소 6장 | 해변·해안 도로·하구 습지·낮은 주택가·언덕 공원·높은 학교. 수위 예측·영향 분석 | `docs/generated-prompts-coast.json` |
| 상황 장면 14장 | 관측소·교실·등굣길·냉방·물건 생산·숲의 변화·급식·다시 쓰기·수선·물병·더위·대기전력·집·가뭄. 관측·자원 조사·생활 선택·영향 분석 | `docs/generated-prompts-core.json`, `docs/generated-prompts-scenes-school.json`, `docs/generated-prompts-scenes-home.json`, `docs/generated-prompts-drought.json` |

- 보존 원본: `references/generated/concept-art/*.png`.
- 적용 파일: `assets/concept-art/*.webp`, 25장 합계 약 3.47MiB.
- 제작 처리: `scripts/prepare-concept-art.mjs`에서 장면은 1280×720, 대상 그림은 투명 여백을 유지한 640×480으로 맞춰 WebP로 압축한다. 그림의 의미를 바꾸는 합성이나 배경 제거는 하지 않는다.
- 개별 파일 크기·용량·원본 SHA256: `docs/concept-art-manifest.json`.
- 화면별 연결: `src/concept-art.js`. 기존 홈·지도·시설의 전체 배경은 유지하고, 생활 선택 카드에는 상황별 그림을 적용했다.

열 개념 영상도 이 그림을 사용해 다시 인코딩했다. 그림은 장소와 시설을 보여 주고, 그래프·수면·시설 배치 순서와 위험 막대는 코드로 계산한다. 자막은 이미지나 영상에 굽지 않고 화면 텍스트로 제공한다. 영상·포스터는 총 30파일, 약 7MiB다. 생성 그림은 교육용 가상 표현이며 실제 장소의 관측 사진이나 미래 예측 지도가 아니다.

## 2026-11-09 정리

효과음은 866a6d0부터 Web Audio 합성음(`src/theme-effects.js`)이라 위 Kenney mp3 8개와 라이선스는 배포본에서 빼 `_unused/audio-kenney/`로 옮겼다(원본 보존). 관측소 그림 v1(`scene-observe.webp`)은 v2로 바뀌어 `_unused/concept-art/`로 옮겼다. 원본 PNG는 `references/generated/concept-art/`에 그대로 있다.

## 나눔스퀘어 네오 UI 글꼴 (2026-11-10)

네이버 공식 배포 원본 WOFF2 Regular/Bold를 수정 없이 함께 제공한다.
- 공식 안내: https://campaign.naver.com/nanumsquare_neo/
- 원본: https://campaign.naver.com/nanumsquare_neo/download/NaverNanumSquareNeo.zip
- 라이선스: SIL Open Font License 1.1. 전체 저작권 안내·전문은 `fonts/NanumSquareNeo-OFL.txt`.
- 기존 영상·삽화에 포함된 글자는 영상 제작 당시 글꼴을 유지한다.
- 2026-11-21 화면용 부분 글꼴: `fonts/climate-body-400.woff2`·`climate-body-700.woff2`는 위 원본에서 앱 화면 글자만 남긴 파일이다(`scripts/subset-fonts.py`, fontTools). OFL의 수정본이라 글꼴 안쪽 이름을 예약 글꼴 이름(NanumSquareNeo)이 아닌 「Climate Lab Body」로 바꿨고, 라이선스 전문은 같은 `fonts/NanumSquareNeo-OFL.txt`를 따른다. 원본 두 파일은 그대로 두고, 부분 글꼴에 없는 글자가 나오면 원본을 받아 쓴다. 인증서 PNG는 화면에서 불러온 같은 글꼴로 캔버스에 그린다.

## 과학 개념 장면 보강 · 2026-11-12

사용자의 교육게임 고도화 요청에 따라 Codex 내장 `image_gen`으로 해안 지형, 많은 비의 영향과 안전한 이동, 하루의 눈 관찰 장면 3장을 생성했다. 그림은 글자 없이 만들고 설명·개념 강조·조작 안내는 HTML로 제공한다.

| 적용 파일 | 용도 |
|---|---|
| `assets/concept-art/scene-coast-landscape.webp` | 해안 모형의 공간 이해와 영향 활동 도움말 |
| `assets/concept-art/scene-rain-safety.webp` | 낮은 길에 고인 빗물과 높은 길로 안전하게 이동하는 대응 |
| `assets/concept-art/scene-snow-day.webp` | 하루의 눈과 긴 기간 기록을 구별하는 관측·판단 |

원본은 `references/generated/concept-art/`에 보존한다. 배포 파일은 960×540 WebP이며 세 장 합계 410,492바이트다. 생성 프롬프트·원본·이용 조건 확인 사항은 `docs/generated-prompts-learning-20261112.json`, 크기·해시는 `docs/concept-art-manifest.json`에 기록했다. 그림과 실제 활동 화면을 직접 확인했다.

`evidence`·`effects` 영상의 장면 그림을 적용하고 `observe` 영상의 누락된 단위 문구를 복구해 기존 HyperFrames 제작 경로로 다시 렌더링했다. 모형 수면과 그래프는 계산된 자료로 표현한다. 생성 장면의 수위·날씨·배치는 수치 판정에 사용하지 않는다.

## 지도 악당 효과음 · CC0 · 2026-11-17

지도 악당 조우의 공격·타격·퇴장·등장·접촉·전체 격퇴 소리. 과학34 공통 효과음 라이브러리(`_shared/sfx-library-20261117`, `manifest.json`)에서 골랐고, 모두 원본 페이지에서 **CC0 1.0**을 다시 확인한 파일이다(라이브러리 처리: 앞뒤 무음 제거·짧은 페이드·음량 맞춤, 모노 44.1 kHz MP3 112 kbps, 피치·속도 변경 없음). 출처 표기 의무는 없지만 기록으로 남긴다. 기후 단원에 맞게 공격과 퇴장은 바람 휙 소리로 정했다. 일반 화면 효과음은 기존 코드 합성음 그대로다.

| 동작 | `assets/audio/sfx/` 파일 | 원본 제목 | 제작자 | 원본 페이지 |
|---|---|---|---|---|
| 공격 시작(휙) | `wind-whoosh-02.mp3` | swosh windy 36.flac | qubodup | https://freesound.org/people/qubodup/sounds/60023 |
| 1·2타 명중(재생 속도 1.08·0.9) | `hit-light-01.mp3` | TOONY pops.wav | mikala_oidua | https://freesound.org/people/mikala_oidua/sounds/321163 |
| 3타 명중 | `hit-heavy-03.mp3` | body_hit.wav | insanity54 | https://freesound.org/people/insanity54/sounds/276600 |
| 악당 퇴장(바람에 날아감) | `wind-whoosh-03.mp3` | Slow Swosh 40 | qubodup | https://freesound.org/people/qubodup/sounds/60027 |
| 악당 등장(지도 화면에 처음 보일 때 1회. 2026-11-19까지는 첫 접근 때) | `villain-appear-03.mp3` | anime.wav | 1urker | https://freesound.org/people/1urker/sounds/457306 |
| 접촉 피격 | `hurt-bump-01.mp3` | LowHit_01.wav | Faulkin | https://freesound.org/people/Faulkin/sounds/336495 |
| 다섯 악당 모두 격퇴(2026-11-18부터 마지막 악당은 성취 카드의 컬렉션 완성 징글이 대신하고, 카드가 뜨지 않을 때만 난다) | `victory-jingle-04.mp3` | game-win.mp3 | mickleness | https://freesound.org/people/mickleness/sounds/269198 |

- 연결: `src/audio.js`의 `MAP_CUES`, 재생은 `src/theme-effects.js`(효과음 켜기·효과음 크기·음소거·숨긴 탭 정지·첫 터치 뒤 재생을 그대로 따른다). 파일을 아직 받지 못한 순간에는 기존 합성음으로 대신한다.
- 공격 버튼을 누르면 휙, 80 ms 뒤 명중음. 3타는 명중음 뒤 퇴장 바람 소리. 마지막 악당일 때 승리 소리는 약 2.75초에 끝나 2.92초에 열리는 지도 피날레 배경음과 겹치지 않는다. (2026-11-19) 지도 피날레는 축하 징글이 끝난 뒤에 열린다.

## 2026-11-18 잎새 지도 안내 음성

지도 안내 `audio/voices/el-map-0.mp3`(이번 목적지는 언덕 관측소!…)를 잎새의 기존 ElevenLabs 목소리(Bee, `eleven_v4`, 유료 요금제 상업 이용 가능)로 다시 만들었다. 실제 사람의 목소리를 복제하지 않았다. 생성 ID·받아쓰기·SHA-256은 `docs/VOICE-FILL-20261118.json`과 `audio/voices/manifest.json`에 있다. 
## 2026-11-18 캐릭터 목소리 통일·팝업 음성

잎새·물방울의 나머지 지도 안내·힌트·다시 생각하기 대사, 이야기·배지·엔딩·인증서 내레이션, 개념 영상 자막, 도움말 개념·안내, 악당 말풍선 음성(`audio/voices/el-*.mp3`, 109줄)을 ElevenLabs 공식 API(유료 Creator 요금제, 상업 이용 가능) `eleven_v4`로 만들었다. 캐릭터마다 한 목소리만 쓴다(잎새 Bee, 물방울 SK, 내레이터 Haemi, 날씨 바꿔치기 악당 Harry). 실제 사람의 목소리를 복제하지 않았다. 요청 ID·받아쓰기·SHA-256은 `docs/VOICE-FILL-20261118.json`과 `audio/voices/manifest.json`에 있다.

## 2026-11-21 다시 생각하기 음성 2줄 새 녹음

활동 6·8(`retry-5`·`retry-7`)의 화면 오답 문구가 11-12·11-14에 바뀌어 옛 녹음이 붙지 않던 것을 같은 목소리로 다시 만들었다(`audio/voices/el-retry-5-v2.mp3` 물방울 SK `vn80HZNY7EsdYzoFRYZm`, `el-retry-7-v2.mp3` 잎새 Bee `FhznnhFhq61uh1kbvfw1`, `eleven_v4`, ElevenLabs 공식 API·유료 Creator 요금제, 한 줄당 한 번 생성). 요청 ID·받아쓰기·음량·SHA-256은 `audio/voices/manifest.json`과 `docs/VOICE-FILL-20261118.json`. 옛 파일 `el-retry-5.mp3`·`el-retry-7.mp3`는 지우지 않았고 앱이 부르지 않는다.

## 2026-11-18 성취 카드

지도 악당(날씨 바꿔치기 악당)을 세 번 맞혀 물리치면 받는 성취 카드 5장의 그림과 소리.

- 그림 `reward-cards/card-{1..5}-{0..4}.webp`(640×960), `reward-cards/thumb-{1..5}-{0..4}.webp`(96×144): 2026-11-18 ChatGPT 앱의 Codex 내장 이미지 도구(GPT 이미지)로 이 프로젝트를 위해 생성했다. 학생 대원(`field-team.webp` 위쪽 걷기 그림)과 앵무새 잎새(`ipsae-parrot.webp`, `ipsae-parrot-talk.webp`), 각 시설의 배경 그림을 화풍 참고로 붙였다. 글자 없이 생성했고 테두리·별·이름은 코드(`src/reward-cards.js`, `src/reward-cards.css`)로 올린다. 원본 PNG는 `_scratch/reward-cards-20261118/gen/16/`에 있다(Git 제외). 학습용 장면 그림이며 수치·판정에 쓰지 않는다. 생성 계정의 요금제·약관에 따른 이용 권리는 위 「도구·라이선스 검토」의 생성 이미지와 같은 조건으로 확인한다.
- 소리: 과학34 공통 효과음 라이브러리(`_shared/sfx-library-20261117`, `manifest.json`)에서 그대로 복사했다(가공은 라이브러리에서 한 무음 제거·짧은 페이드·음량 맞춤뿐). 모두 **CC0 1.0**이며 라이브러리 작성 때(2026-11-17) 원본 페이지에서 라이선스를 다시 확인했다.

| 쓰는 곳 | `assets/audio/sfx/` 파일 | 원본 제목 | 제작자 | 원본 페이지 |
|---|---|---|---|---|
| 카드가 날아올 때·보관함 칸으로 날아갈 때(휙) | `wind-whoosh-03.mp3`(악당 퇴장과 같은 파일) | Slow Swosh 40 | qubodup | https://freesound.org/people/qubodup/sounds/60027 |
| 카드 공개(브론즈·실버·골드) | `reward-01.mp3` | Fantasy_ui_Button_3.wav | ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/376745 |
| 카드 공개(홀로·레전드, 긴 징글) | `reward-03.mp3` | Achievement Happy Beeps Jingle | CogFireStudios | https://freesound.org/people/CogFireStudios/sounds/619838 |
| 카드가 보관함 칸에 들어갈 때 | `pickup-01.mp3` | item-pickup-v1.wav | DeltaCode | https://freesound.org/people/DeltaCode/sounds/678384 |
| 다섯 장을 모두 모았을 때(카드는 2026-11-19부터 악당 퇴장 대사가 끝난 뒤에 뜬다. 이 징글은 끝까지 나고, 지도 파이널 영상과 파이널 곡은 이 징글이 끝난 뒤 열린다) | `victory-jingle-01.mp3` | Game Success Fanfare Short | el_boss | https://freesound.org/people/el_boss/sounds/677858 |

- 연결: `src/audio.js`의 `CARD_CUES`, 재생은 지도 악당 효과음과 같은 경로(`src/theme-effects.js`)라 효과음 켜기·효과음 크기·전체 소리 끄기·숨긴 탭 정지를 그대로 따른다. 효과음은 한 번에 하나만 난다(2026-11-19부터는 아래 「지도 발자국·스테이지 열림 소리」의 세 갈래 규칙).

## 지도 발자국·스테이지 열림 소리 · CC0 · 2026-11-19

지도에서 대원이 걷는 발자국과, 지도의 새 시설(또는 중앙 작전실)이 처음 열릴 때 나는 소리. 과학34 공통 효과음 라이브러리(`_shared/sfx-library-20261117`, `manifest.json`·`CREDITS.md`)에서 그대로 복사했다(가공은 라이브러리에서 한 앞뒤 무음 제거·짧은 페이드·음량 맞춤뿐, 모노 44.1 kHz MP3 112 kbps). 모두 **CC0 1.0**이며 라이브러리 작성 때(2026-11-17) 원본 페이지에서 라이선스를 다시 확인한 파일이다. 출처 표기 의무는 없지만 기록으로 남긴다.

| 쓰는 곳 | `assets/audio/sfx/` 파일 | 원본 제목 | 제작자 | 원본 페이지 |
|---|---|---|---|---|
| 지도 발자국(번갈아) | `step-01.mp3` | Footstep on Stone | sgossner | https://freesound.org/people/sgossner/sounds/197778 |
| 지도 발자국(번갈아) | `step-02.mp3` | concrete footstep 4 | Yoyodaman234 | https://freesound.org/people/Yoyodaman234/sounds/166506 |
| 스테이지 열림(바람 같은 짧은 스와이프) | `open-03.mp3` | maximize_003 | Kenney (Interface Sounds 1.0) | https://kenney.nl/assets/interface-sounds |
| 스테이지 열림(0.12초 뒤 작은 종소리) | `twinkle-03.mp3` | Fantasy_ui_Button_2.wav | ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/376746 |

- 연결: `src/audio.js`의 `STEP_CUES`·`MAP_CUES['map-open']`, 재생은 `src/theme-effects.js`. 효과음 켜기·효과음 크기·전체 소리 끄기·숨긴 탭 정지를 그대로 따른다.
- 발자국: 대원이 실제로 움직이는 동안 300 ms마다 한 번(벽에 막히거나 대화창·카드·영상·파이널 창이 떠 있으면 나지 않는다), 두 파일을 번갈아 재생 속도 ±6% 안에서 바꿔 낸다. 크기는 효과음 크기의 0.6배(기본 25에서 0.15), 대사 중에는 절반. 멈추면 마지막 소리를 0.06초에 줄여 끝낸다.
- 스테이지 열림: 지도를 열었을 때 직전에 보여 준 지도보다 새로 열린 곳이 있으면 한 번. 새로고침·재방문 때는 다시 나지 않고, 교사 미리보기(모든 단계 한 번에 열기)에서는 나지 않는다. 악당의 등장음과 인사 대사는 이 소리 뒤(0.8초)에 시작한다.
- 소리 갈래(2026-11-19): 화면 조작 합성음은 한 번에 하나(새 조작음이 이전 조작음만 끊는다), 지도 전투·카드·열림 소리는 서로 겹쳐 최대 네 개, 발자국은 따로 하나. 조작음과 발자국은 전투·카드 소리를 끊지 않는다. 화면 조작 합성음의 크기 계수는 0.045에서 0.28로 올렸다(효과음 크기 25에서 약 0.011 → 0.07).

## 2026-11-21 인트로·마무리 영상 (`films/intro.mp4`, `films/finale.mp4`)

- (19:40) 마무리 셋째 장면(F-3)을 Gemini 앱 Veo 영상(보조 계정 2)으로 바꿨다. 이제 여섯 장면 모두 실제 영상이고, 영상 오른쪽 아래 Veo 표시는 그대로 둔다.
- (16:50 최종) 장면 출처·계정·시각, 새 대사 `el-intro-3`·`el-finale-4`(잎새 Bee), 자막(영상 안, `burn.py`·주아체 OFL), 끝 장면 배지는 `docs/story-films-20261121/README.md`. 아래는 첫 판 기록이다.

- 장면 그림 6장: GPT 이미지(Codex 내장 이미지 도구, ChatGPT 로그인)로 만들고 기존 그림(`home.webp`, `village.webp`, `design.webp`, `reward-cards/card-1-0.webp`, `ipsae-parrot.webp`, `home-otter.webp`, 악당 스프라이트)을 참고 그림으로 붙였다. 원본·프롬프트: 외장 `_scratch/films-16-20261121/frames/`, `prompts.json`.
- 움직이는 장면 2컷(인트로 앞 두 장면): Google Flow `Omni 1.2 Flash`, 시작·끝 프레임 지정(프레임 → 동영상), 2026-11-21. 프롬프트 `_scratch/films-16-20261121/clips.json`. 이 지역은 Flow 워터마크 표시가 필수라 화면 구석의 작은 표시를 그대로 둔다.
- 나머지 장면(인트로 마지막·마무리 3장면): 같은 그림을 ffmpeg로 천천히 확대·이동하고 디졸브로 이은 장면. 제목 로고는 `logo-title.webp`를 ffmpeg로 얹었다(`_scratch/films-16-20261121/render.py`).
- 영상에는 소리가 없다. 앱이 장면마다 기존 내레이션(`story-1~3`, `ending-1·2`)과 새 내레이션 `el-finale-2.mp3`(ElevenLabs `eleven_v4`, 목소리 Haemi `ZjAPD4f11zlnEnZpKDgo`, 요청 ID `7JR4eQmFAUGOOxmyQlmd`)를 재생하고 자막을 띄운다.


## 인증서 테두리 · 2026-11-22

- `certificate-frame-20261122.webp`(1800×1273, 167226바이트): Codex 기본 이미지 도구(GPT 이미지)로 1회 생성했다. 해·구름·온도계·잎·잎새 깃털·풍력 날개·강을 바깥에 두고 가운데를 비웠다. 참고는 이 프로젝트 `home.webp`·`ipsae-parrot.webp`와 05 인증서 테두리다. 글자는 그림에 넣지 않고 코드로 올린다.
- 원본: `references/certificate/certificate-frame-20261122.png`, 전체 프롬프트: `references/certificate/PROMPT-16.txt`. 생성 계정의 요금제·이용 조건 증빙은 기존 장부의 미확인 항목을 그대로 유지한다.

## 미래 도시 소품 · 2026-11-30 (`assets/future-city/*.webp`)

- 태양광판·옥상 정원·빗물 정원·물막이·나무 공원·작은 풍력기 6종: Codex 기본 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬)로 3×2 소품 시트 1장을 생성했다. 참고 그림은 이 프로젝트의 지도 캡처(`_scratch/map-ideas-20261129/refs/ref-16.png`)다. 글자 없음.
- 원본: `references/generated/map-upgrade-20261130/future-props-sheet.png`(1536×1024, 투명 배경). `scripts/prepare-future-props.mjs`로 칸마다 잘라 높이 176px 이하 WebP(합계 약 112KB)로 만들었다. 생성 계정의 요금제·이용 조건 증빙은 기존 장부의 미확인 항목을 그대로 따른다.

## 지도 메달·기후 보드·날씨 스프라이트 · 2026-11-30 (`assets/map-upgrade/*.webp`)

- Codex 기본 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬)로 시트 7장을 생성했다. 참고 그림은 이 프로젝트의 지도 캡처와 위 소품 시트, 메달은 노드 지도 시안(`_scratch/map-ideas-20261129/11-combo-1-4-7.png`)이다. 글자·숫자 없음.
  - `medals`(장소 메달 6종) · `board`(날씨 다이얼과 빈 양피지 틀) · `trendline`(들쭉날쭉한 선과 굵은 추세선, 수치 없음) · `bits1`(체크 배지, 자물쇠 배지, 금 구슬, 반짝이, 다이얼 바늘, 작업대 메달) · `bits2`(눈송이 카드, 빈 부지, 안개, 두루마리 이름표, 금빛 고리, 핀) · `weather`(해·구름·비·눈·바람 아이콘, 잎) · `particles`(빗줄기, 물 튐, 눈 결정, 눈 알갱이, 바람결, 구름)
- 원본과 전체 프롬프트: `references/generated/map-upgrade-20261130/*.png`, `PROMPTS.txt`. `scripts/prepare-future-props.mjs`로 칸마다 잘라 옅은 번짐을 걷고 WebP 32개(합계 약 444KB)로 만들었다. 생성 계정의 요금제·이용 조건 증빙은 기존 장부의 미확인 항목을 그대로 따른다.

## 활동 장면 그림 3장 · 2026-12-01 (`assets/concept-art/scene-bus.webp`, `scene-school-forest.webp`, `scene-blossom.webp`)

- 활동 3 「공동 버스」·「초록 학교」, 활동 6 「기온 변화」가 다른 장면의 그림을 다시 쓰고 있어 그 장면의 그림을 새로 만들었다. Codex 기본 이미지 도구(GPT 이미지, `gpt-imagegen` 스킬), 참고 그림은 이 프로젝트의 `references/generated/concept-art/scene-commute.png`다. 글자·숫자 없음.
- 원본과 전체 프롬프트: `references/generated/concept-art/scene-bus.png`, `scene-school-forest.png`, `scene-blossom.png`, `PROMPTS-20261201.txt`. 기존 장면과 같은 설정(1280×720, WebP 품질 82)으로 줄였고 `docs/concept-art-manifest.json`에 원본 해시를 적었다. 생성 계정의 요금제·이용 조건 증빙은 기존 장부의 미확인 항목을 그대로 따른다.

## 활동 조작 효과음 · CC0 · 2026-12-01

활동 화면의 조작 소리(맞음·다시 보기·수첩에 담기·카드 집기·시설 놓기·물 실험·도움말 열기). 과학34 공통 효과음 라이브러리(`_shared/sfx-library-20261117`, `manifest.json`·`CREDITS.md`)에서 그대로 복사했다(가공은 라이브러리에서 한 앞뒤 무음 제거·짧은 페이드·음량 맞춤뿐). 모두 **CC0 1.0**이며 라이브러리 작성 때(2026-11-17) 원본 페이지에서 라이선스를 다시 확인한 파일이다. 도시 시험의 바람 소리는 이미 있던 `wind-whoosh-03.mp3`를 쓴다. 효과음 크기 설정(`sfxVolume`)을 그대로 따른다.

| 파일 | 쓰는 곳 | 원본 이름 · 만든 이 | 원본 주소 | SHA-256 앞 16자 |
|---|---|---|---|---|
| `correct-04.mp3` | 맞혔을 때, 활동 완료 | confirmation_002 · Kenney | https://kenney.nl/assets/interface-sounds | 44de4688012f7a7d |
| `retry-01.mp3` | 다시 볼 때 | question_002 · Kenney | https://kenney.nl/assets/interface-sounds | c445e6e4a49c8cd2 |
| `page-01.mp3` | 수첩에 담을 때 | paper flip 1.wav · gynation | https://freesound.org/people/gynation/sounds/82377 | ce598fe372a55a8c |
| `twinkle-02.mp3` | 수첩에 담을 때(작은 종) | anime.wav · 1urker | https://freesound.org/people/1urker/sounds/457306 | 1990f3839a7807aa |
| `pickup-02.mp3` | 카드를 집어 놓을 때 | Item or Material Pickup Pop 1 of 3 · el_boss | https://freesound.org/people/el_boss/sounds/665183 | e05abc891948889b |
| `drop-01.mp3` | 시설을 놓을 때 | drop_003 · Kenney | https://kenney.nl/assets/interface-sounds | db64c35b9c0c1fcd |
| `water-splash-04.mp3` | 해수면 실험 시작 | Water drop / Splash · bxyorna | https://freesound.org/people/bxyorna/sounds/410335 | bb55693a70fddfa8 |
| `open-01.mp3` | 도움말 열기 | maximize_008 · Kenney | https://kenney.nl/assets/interface-sounds | 97a1d190f691160a |

## 오답음 교체 · 자체 제작 · 2026-12-06

- `wrong-glide-01.mp3`: 활동 오답과 지도 악당 문제 오답에 같이 쓰는 「다시 해 보자」 소리. 부드러운 낮은 음 하나가 0.5초 동안 F4에서 Bb3으로 내려간다. 외부 소리·생성 서비스 없이 코드로 합성했다(`scripts/make-wrong-cue.py`, 파이썬 표준 라이브러리 + ffmpeg MP3 인코딩). 제3자 권리 없음. SHA-256 앞 16자 `ed3c657086846ca8`.
- 바꾼 까닭: 원래 쓰던 `retry-01.mp3`(Kenney question_002)는 earshot에서 「success chime」 z 3.14, 「wrong answer」 z 2.66으로 정답음처럼 들렸다. 새 소리는 「wrong answer」 z 3.44, 「success chime」 z 2.22, 「harsh error buzzer」 z 0.72다. `retry-01.mp3`는 지우지 않았고 앱이 부르지 않는다.

## 다시 만든 음성 1줄 · 2026-12-01

- `assets/audio/voices/el-brief-0-v2.mp3`: 활동 1 도움말의 첫 안내 문장이 바뀌어(관찰 질문이 생김) 같은 목소리(잎새 · ElevenLabs Bee, `eleven_v4`, 공식 API)로 다시 만들었다. 받아쓰기 일치 1.0. 기록은 `docs/VOICE-FILL-20261118.json`의 `brief-0`(requestId 포함). 요금제는 2026-12-01 계정 조회에서 Creator였다.

## 성취 기록 배지 6개 · 2026-12-01 (120점 고도화)

- 원본: `references/generated/score-120-20261201/ach-badges.png`(1536×1024, 투명 배경, 3×2 배지 한 장, sha256 앞 16자리 `8fd06162ac0f9b66`). GPT 이미지(Codex 기본 이미지 도구, ChatGPT 로그인)로 2026-12-01 21:32에 만들었다(같은 작업의 첫 시도). 그 시도가 사용량 한도로 멈춰 프롬프트 글은 남지 않았다. 그림 내용은 다시 연 작업에서 직접 열어 확인했다(별·도와주는 손·새싹·책·인쇄기·체크 잎, 글자 없음).
- 쓰는 곳: `assets/achievement/ach-alone.webp`(혼자 해냈어요), `ach-helped.webp`(도움받아 해냈어요), `ach-trying.webp`(아직 도전 중), `ach-done.webp`(기록 전에 끝낸 활동), `ach-book.webp`(보관함의 「나의 성취 기록」 버튼), `ach-print.webp`(인쇄 버튼). 칸마다 잘라 투명 여백을 걷고 160×160 webp로 바꿨다(sharp, 프로젝트의 `prepare-concept-art.mjs`와 같은 방식).

## 다시 만든 음성 2줄 · 2026-12-02

- `assets/audio/voices/el-retry-3-v2.mp3`(잎새 · ElevenLabs Bee), `el-retry-5-v3.mp3`(물방울 · ElevenLabs SK): 활동 4·6의 다시 보기 문장을 3~4학년이 읽기 쉬운 문장으로 바꿔 같은 목소리·`eleven_v4`(공식 API)로 다시 만들었다. 받아쓰기 일치 1.0 · 0.972. 기록은 `docs/VOICE-FILL-20261118.json`(requestId 포함). 요금제는 2026-12-02 계정 조회에서 Creator였다.

## 2026-12-05 소리 크기 맞춤 (새 생성 없음)

- `audio/bgm/final-theme-lv.mp3`: 같은 Suno 곡에 +2.6 dB만 더한 파일(메인 테마와 크기 맞춤). 출처·권리는 위 배경음 2곡 줄과 같다.
- `audio/voices/{welcome-1,facility-0~4,hint-1~3,hint-4a,hint-4b,hint-9}-lv.mp3`: 같은 ElevenLabs 녹음에 +2.2~3.3 dB와 −1.5 dBTP 리미터만 더한 파일. 목소리·요금제·권리는 원래 줄과 같고, 줄마다 `audio/voices/manifest.json`에 원본 SHA를 남겼다. 원본은 `_unused/audio-superseded-20261205/`.

## 열 스테이지 놀이 그림 · 2026-12-24 (`assets/stages/*.webp`)

- 원본: `references/generated/play-20261224/*.png`. GPT 이미지(Codex 기본 이미지 도구, ChatGPT 로그인, `gpt-imagegen` 스킬)로 2026-12-24에 한 장씩 만들었다. 캐릭터는 이 게임의 기존 다람쥐·수달 그림을 참고 이미지로 넣어 화풍을 맞췄고, 글자·로고·실제 상표는 넣지 않았다. 프롬프트 전부는 `references/generated/play-20261224/prompts.json`.
- 가공: `scripts/build-stage-art.py` + `scripts/stage-art.json`(어느 원본의 어느 칸이 어떤 이름인지). 옅은 안개를 걷고 칸마다 잘라 같은 크기 시트로 다시 짰다. 그림 내용은 바꾸지 않았다.

| 파일 | 쓰는 곳 |
| --- | --- |
| `board-paper·wood·scanner·station·lab·marquee·story·chalk·blueprint` | 활동마다 다른 질문판(원본 `sheet-boards`) |
| `tools`, `friends`, `squirrel`, `weather`, `snow`, `water`, `one-sun·ruler·pole·thermo`, `bg-hill·yard-day·yard-night·frost·quay` | 활동 1 관측 도구 놀이, 활동 1·2 그림표 |
| `owl`, `desk`, `bg-desk` | 활동 2 부엉이 탐정의 밤 책상 |
| `drone`, `capsules` | 활동 3 꼬마 드론 스캐너 |
| `train`, `bridge`, `rail`, `bg-canyon` | 활동 4 협곡 다리와 두더지 기차 |
| `lab`, `land`, `water`, `bg-lab` | 활동 5 바닷가 수조 |
| `raccoon`, `film-road·wetland·heat·drought`, `bg-theater` | 활동 6 꼬마 극장 |
| `squirrel`, `gauges`, `weather`, `bg-day-morning·road·lunch·heat·bag` | 활동 7 다람쥐의 하루 |
| `bear`, `scale`, `gauges`, `bg-market`, `bg-promise` | 활동 8 저울 가게와 약속 나무 |
| `beaver`, `gauges`, `weather`, `bg-island`, `bg-island-storm` | 활동 9·10 섬 도시와 폭풍 시험 |

## 안내 말을 맞춘 목소리 11개 · 2026-12-24

- `audio/voices/{el-hint-0-v2,el-hint-1,el-hint-3,el-hint-7-v2,el-hint-8,el-retry-7-v3,el-retry-8-v2}.mp3`(잎새 · ElevenLabs Bee), `audio/voices/{el-hint-4b,el-hint-5-v2,el-retry-5-v4,el-learn-detail-5-v2}.mp3`(물방울 · ElevenLabs SK): 활동 화면이 새 놀이로 바뀌어 화면 글과 말을 맞추려고 같은 목소리·`eleven_v4`·공식 API로 다시 만들었다. 줄별 요청 ID와 받아쓰기 결과는 `docs/VOICE-FILL-20261118.json`. 요금제·권리는 다른 ElevenLabs 대사와 같다.

## 마을 조사소 배경 · 2026-12-25 (`assets/village-office.webp`)

- 시설 1 「마을 조사소」와 활동 3·4의 뒤 배경이다. 전에는 언덕 관측소와 같은 `city.webp`를 썼다. `city.webp`는 언덕 관측소(시설 0)와 활동 1·2에 그대로 남아 있다.
- 원본: `references/generated/village-office-20261225/village-office-1.png`(1672×941). GPT 이미지(Codex 기본 이미지 도구, ChatGPT 로그인, `gpt-imagegen` 스킬)로 2026-12-25에 1회 생성했다. 이 프로젝트의 `city.webp`(화풍)와 `village.webp`의 마을 조사소 건물 부분(건물 모양)을 참고 그림으로 붙였다. 프롬프트 전문은 같은 폴더 `PROMPT.txt`. 글자·로고·수치·사람은 없다.
- 가공: 같은 폴더 `make.py`(Pillow)가 WebP quality 88로 바꾼다. 학교 종탑 꼭대기 장식의 가로대가 십자가로 보일 수 있어 그 몇 픽셀만 언덕 색으로 채웠고, 나머지 그림은 그대로다.

## 위험한 땅·색연필·까치 신문사 그림 · 2026-12-25 (`assets/stages/*.webp`)

- 원본: `references/generated/upgrade-20261225/*.png` 6장. GPT 이미지(Codex 기본 이미지 도구, ChatGPT 로그인, `gpt-imagegen` 스킬)로 2026-12-25에 한 장씩 만들었다. 이 게임의 놀이 그림(2026-12-24)을 화풍 참고로 붙였고 글자·숫자·로고·사람은 없다. 프롬프트 전부와 참고 그림 이름은 같은 폴더 `prompts.json`.
- 가공: `scripts/build-stage-art.py` + `scripts/stage-art.json`. 크기를 줄이고 WebP로 바꾸기만 했다.

| 파일 | 쓰는 곳 |
| --- | --- |
| `land-hot`, `land-flood` | 활동 10. 위험이 남은 땅이 갈라진 뜨거운 땅, 물에 잠긴 땅으로 바뀐다 |
| `one-pencil`, `one-ring` | 활동 2. 기록에 동그라미를 치는 빨간 색연필과 남는 동그라미 |
| `bg-press`, `one-news` | 마지막 「까치 신문사」의 배경과 신문 |

## 미래도시 설계와 대비 시험 (2026-12-28)

- assets/stages/town-coast.webp, town-heat.webp, town-rain.webp, town-test.webp · 이 프로젝트를 위해 OpenAI 이미지 생성으로 제작한 마을 전경과 주민별 전후 그림. design, test 개념 영상에도 같은 그림 사용.
- 안내 및 개념 음성 6개 · ElevenLabs via Higgsfield, Hana와 Kevin. 각 음성의 생성 기록은 assets/audio/voices/manifest.json 참조.
