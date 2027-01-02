# 자동 채점

글씨는 기기 안에서만 읽는다. 쓴 글씨를 모으거나 보내지 않는다.

## 채점하는 방법

- `judge.js`는 무슨 글자인지 맞히지 않는다. 적혀야 할 글자를 알고, 그 글자가 아닐 가능성이 몇 배인지 잰다. 작은 합성곱 신경망(`hangul-model.js`)이 첫 자음, 모음, 받침의 가능성을 낸다.
- 문제 하나는 칸마다 잰 값을 더해서 정한다. 한 글자가 조금 흐려도 나머지가 또렷하면 맞음이 된다.
- 글자 전체가 또렷하게 다른 글자로 읽힐 때만 틀림이다. 나머지는 노랑(읽기 어려움)이고, 틀렸다는 뜻이 아니다.
- 낙서가 우연히 맞는 일을 막으려고 안내 글자의 획과 떨어진 거리, 잉크의 양을 한 번 더 본다.
- 문장 부호와 띄어쓰기는 크기와 모양으로 가린다.
- 기준값(`JUDGE`)은 학습에 쓰지 않은 글꼴과 획 데이터를 많이 흐트러뜨린 글씨로 정했다. 사람 글씨로 맞추지 않았다.

## 측정 (문제 하나 단위)

급수표의 1,000문제를 글자마다 시험 글씨로 바꿔 여섯 번씩 만들었다(6,000개). 글자 581개가 모두 들어 있다. 틀린 문제는 글자 하나를 자음이나 모음 하나만 다른 글자로 바꾼 것이다. 부호는 넣지 않았다. 사람 글씨는 [HangulDB](https://github.com/callee2006/HangulDB)의 PE92와 SERI95에서 따로 떼어 둔 절반으로 한 번만 쟀다. 두 자료는 라이선스가 적혀 있지 않아서 재는 데만 썼고, 학습과 기준값 정하기에는 쓰지 않았다.

| | 사람 글씨 전체 | 또박또박 쓴 사람 글씨(PE92) | 획으로 만든 글씨 | 학습에 쓰지 않은 글꼴 |
|---|---|---|---|---|
| 맞게 쓴 문제를 바로 맞음으로 | 72.3% | 86.8% | 96% | 85.8% |
| 　낱말만 | 82.5% | 92.3% | 98.4% | 92.4% |
| 　문장만 | 56.3% | 78.1% | 92.1% | 75.4% |
| 맞게 쓴 문제를 틀림으로 | 8 / 6,000 | 0 / 6,000 | 0 / 6,000 | 0 / 6,000 |
| 　낱말만 | 1 / 3,654 | 0 / 3,654 | 0 / 3,654 | 0 / 3,654 |
| 　문장만 | 7 / 2,346 | 0 / 2,346 | 0 / 2,346 | 0 / 2,346 |
| 틀린 글자가 하나 든 문제를 맞음으로 | 103 / 6,000 | 92 / 6,000 | 17 / 6,000 | 43 / 6,000 |
| 　낱말만 | 91 / 3,654 | 73 / 3,654 | 15 / 3,654 | 32 / 3,654 |
| 　문장만 | 12 / 2,346 | 19 / 2,346 | 2 / 2,346 | 11 / 2,346 |
| 틀린 글자가 하나 든 문제를 틀림으로 | 31.6% | 38.4% | 64.5% | 53.9% |

낙서와 빈칸도 따로 확인했다. 빈칸 581개, 선·점·동그라미·지그재그·반만 쓴 글자·줄을 그어 지운 글자 8,000개 가운데 맞음이 된 것은 없었다. 한 칸에 글자 두 개를 겹쳐 쓴 경우는 1,000개 가운데 2개가 맞음이 되었다.

## 아직 모르는 것

- 아이가 쓴 글씨로는 재지 못했다. 시험 글씨는 어른이 종이에 쓴 것을 스캔한 것이라, 흘려 쓴 글씨와 번진 글씨가 많다.
- 실제 아이패드에서 걸리는 시간은 재지 못했다.

## 학습에 쓴 자료

`uv run tools/train_hangul.py <작업 폴더>`가 아래 자료를 내려받아 학습한다. 글꼴 파일은 저장소에 넣지 않는다.

- `hangul-strokes.js`의 획: 이 앱을 위해 직접 만든 것
- 아래 공개 글꼴 92종. 학습에 79종, 기준값 정하기에 7종, 확인에 6종을 썼다. 이름을 누르면 라이선스가 적힌 공식 페이지나 라이선스 원문이 열린다. 파일을 받은 주소는 [`tools/fonts.json`](../tools/fonts.json)에 있다.
  - SIL OFL: 글꼴 파일을 그대로 팔지 않으면 자유롭게 쓰고 고칠 수 있다.
  - 공공누리 제1유형: 출처를 밝히면 상업적으로 쓰고 고칠 수 있다.

### 네이버 클로바 나눔손글씨 109종

- 만든 곳: NAVER Corporation (글꼴 파일에는 "Copyright © 2019 NAVER Corporation. All rights reserved. Font created by CLOVA AI OCR Team."이라고 적혀 있다.)
- 받은 곳: https://clova.ai/handwriting
- 공식 페이지에 적힌 조건: "나눔손글씨 글꼴은 기업 및 단체 또는 개인 누구나 무료로 사용할 수 있습니다. 다만, 나눔손글씨 글꼴을 유상으로 제공, 판매, 배포하는 것은 금지됩니다."
- 이 조건에는 학습에 써도 되는지, 학습한 결과를 공개해도 되는지가 따로 적혀 있지 않다. 이 앱은 무료이고 글꼴 파일을 나눠 주지 않는다.
- 글꼴 이름: 가람연꽃, 갈맷글, 강부장님체, 강인한 위로, 고딕 아니고 고딩, 고려글꼴, 곰신체, 규리의 일기, 금은보화, 기쁨밝음, 김유이체, 꽃내음, 끄트머리체, 나는 이겨낸다, 나무정원, 나의 아내 손글씨, 노력하는 동희, 느릿느릿체, 다시 시작해, 다진체, 다채사랑, 다행체, 달의궤도, 대광유리, 대한민국 열사체, 동화또박, 둥근인연, 따뜻한 작별, 따악단단, 딸에게 엄마가, 또박또박, 마고체, 맛있는체, 몽돌, 무궁화, 무진장체, 미니 손글씨, 미래나무, 바른정신, 바른히피, 반짝반짝 별, 배은혜체, 백의의 천사, 버드나무, 범솜체, 부장님 눈치체, 북극성, 비상체, 빵구니맘 손글씨, 사랑해 아들, 상해찬미체, 성실체, 세계적인 한글, 세아체, 세화체, 소미체, 소방관의 기도, 손편지체, 수줍은 대학생, 시우 귀여워, 신혼부부, 아기사랑체, 아름드리 꽃나무, 아빠글씨, 아빠의 연애편지, 아인맘 손글씨, 아줌마 자유, 안쌍체, 암스테르담, 야근하는 김주임, 야채장수 백금례, 엄마사랑, 엉겅퀴체, 여름글씨, 연지체, 열아홉의 반짝임, 열일체, 예당체, 예쁜 민경체, 옥비체, 와일드, 외할머니글씨, 왼손잡이도 예뻐, 우리딸 손글씨, 유니 띵땅띵땅, 의미있는 한글, 자부심지우, 잘하고 있어, 장미체, 점꼴체, 정은체, 중학생, 진주 박경아체, 철필글씨, 초딩희망, 칼국수, 코코체, 하나되어 손글씨, 하나손글씨, 하람체, 한윤체, 할아버지의나눔, 행복한 도비, 혁이체, 혜준체, 효남 늘 화이팅, 희망누리, 흰꼬리수리, 힘내라는 말보단

### 공개 글꼴

굵은 글씨는 저작권자이거나 글꼴을 등록한 기관이다.

- **한국교육학술정보원**, SIL OFL: [학교안심 받아쓰기L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=84511&division=font), [학교안심 붓펜 M](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=59493&division=font), [학교안심 책갈피 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143482&division=font), [학교안심 칠판지우개L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=84521&division=font), [학교안심 돌담 M](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=59482&division=font), [학교안심 은하수 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60119&division=font), [학교안심 가을소풍 L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=59476&division=font), [학교안심 그림일기R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=84505&division=font), [학교안심 꾸러기 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=59479&division=font) (확인), [학교안심 자유시간 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143481&division=font), [학교안심 점심시간 B](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60132&division=font), [학교안심 꼬꼬마 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60108&division=font) (기준값), [학교안심 꽈배기 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60123&division=font), [학교안심 맑은날 M](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=59484&division=font), [학교안심 민들레홀씨 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143469&division=font), [학교안심 모험가 B](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60126&division=font), [학교안심 몽당분필 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143468&division=font), [학교안심 나들이L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=84507&division=font), [학교안심 날개 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143466&division=font), [학교안심 나무 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60138&division=font), [학교안심 오카리나 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143478&division=font), [학교안심 리코더 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60113&division=font), [학교안심 색연필 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143473&division=font), [학교안심 시간표 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=143475&division=font), [학교안심 소나기 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60117&division=font), [학교안심 투호 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60121&division=font), [학교안심 운동장 L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60131&division=font), [학교안심 우산 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60118&division=font), [학교안심 여행 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60130&division=font)
- **한국저작권위원회**, SIL OFL: [가비아 봄바람체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10696&division=font), [가비아 솔미체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10697&division=font), [중나좋체 L](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=41260&division=font), [KCC안창호체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60134&division=font), [KCC은영체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10447&division=font) (기준값), [KCC정범체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34230&division=font) (기준값), [KCC김훈체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10443&division=font), [KCC김환기체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34229&division=font), [KCC손기정체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=42902&division=font), [KCC안중근체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10446&division=font) (확인), [KCC 차쌤체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32897&division=font) (기준값), [KCC도담도담체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10444&division=font), [KCC 임권택체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32896&division=font), [KCC무럭무럭체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10445&division=font), [김정철_손글씨체R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=42904&division=font), [나눔바른펜](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10427&division=font), [솔뫼 김대건체 M](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=41264&division=font), [야놀자 야체 R](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=41258&division=font)
- **YoonDesign Inc**, SIL OFL: [EastSeaDokdo](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/eastseadokdo/OFL.txt), [GamjaFlower](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/gamjaflower/OFL.txt), [HiMelody](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/himelody/OFL.txt) (확인), [PoorStory](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/poorstory/OFL.txt)
- **NHN Corporation**, SIL OFL: [NanumBrushScript](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/nanumbrushscript/OFL.txt), [NanumGothic](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/nanumgothic/OFL.txt), [NanumMyeongjo](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/nanummyeongjo/OFL.txt), [NanumPenScript](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/nanumpenscript/OFL.txt)
- **Cute Font Project Authors**, SIL OFL: [CuteFont](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/cutefont/OFL.txt)
- **Do Hyeon Project Authors**, SIL OFL: [DoHyeon](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/dohyeon/OFL.txt)
- **FONTRIX**, SIL OFL: [Dokdo](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/dokdo/OFL.txt)
- **Dongle Project Authors**, SIL OFL: [Dongle](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/dongle/OFL.txt)
- **Gaegu Project Authors**, SIL OFL: [Gaegu](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/gaegu/OFL.txt) (기준값)
- **HanYang I&C Co.,Ltd**, SIL OFL: [GothicA1](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/gothica1/OFL.txt)
- **Gowun Batang Project Authors**, SIL OFL: [GowunBatang](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/gowunbatang/OFL.txt)
- **Gowun Dodum Project Authors**, SIL OFL: [GowunDodum](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/gowundodum/OFL.txt)
- **Hahmlet Project Authors**, SIL OFL: [Hahmlet](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/hahmlet/OFL.txt)
- **Jua Project Authors**, SIL OFL: [Jua](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/jua/OFL.txt)
- **Kirang Haerang Project Authors**, SIL OFL: [KirangHaerang](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/kiranghaerang/OFL.txt)
- **Orbit Project Authors**, SIL OFL: [Orbit](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/orbit/OFL.txt)
- **DXKorea Inc**, SIL OFL: [SingleDay](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/singleday/OFL.txt)
- **SongMyung Project Authors**, SIL OFL: [SongMyung](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/songmyung/OFL.txt)
- **AsiaSoft Inc.**, SIL OFL: [Stylish](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/stylish/OFL.txt)
- **Sunflower Project Authors**, SIL OFL: [Sunflower](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/sunflower/OFL.txt)
- **BM YEONSUNG Project Authors**, SIL OFL: [YeonSung](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/yeonsung/OFL.txt)
- **경상북도**, 공공누리 제1유형: [칠곡할매서체 추유을 할머니체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32887&division=font), [칠곡할매서체 권안자 할머니체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32883&division=font), [칠곡할매서체 김영분 할머니체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32884&division=font), [칠곡할매서체 이종희 할머니체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32886&division=font) (확인), [칠곡할매서체 이원순 할머니체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=32885&division=font) (기준값), [안동엄마까투리체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10453&division=font), [상주다정다감체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=33603&division=font)
- **서울특별시**, 공공누리 제1유형: [Mapo 애민](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10463&division=font), [Mapo 배낭여행](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10462&division=font), [Mapo 다카포](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10460&division=font), [Mapo 당인리발전소](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10459&division=font), [Mapo 꽃섬](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=10458&division=font)
- **국립아시아문화전당**, 공공누리 제1유형: [ACC어린이가을담은체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34217&division=font) (확인), [ACC어린이마음고운체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34218&division=font) (기준값), [ACC어린이하늘맑은체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34219&division=font)
- **대구광역시**, 공공누리 제1유형: [달서달링체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=39916&division=font), [달서힐링체M](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=39918&division=font)
- **강원특별자치도**, 공공누리 제1유형: [속초바다 손글씨](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=60141&division=font), [태백은하수체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=42901&division=font)
- **대한무역투자진흥공사**, 공공누리 제1유형: [코트라 손글씨체](https://www.kogl.or.kr/recommend/recommendDivView.do?recommendIdx=34223&division=font) (확인)
