<div align="center">

# 착시 공장

**Claude가 손에 잡히는 착시를 만들고, 인쇄하기 전에 정말 되는지 증명까지 하는 스킬**

[English](README.md) | [한국어](README.ko.md)

<a href="https://tigerjk9.github.io/illusion-factory/?lang=ko"><img src="docs/shadow.gif" width="760" alt="산호처럼 생긴 흰 조각이 방 모서리에서 돈다. 멈추기 전에는 그림자가 뒤죽박죽이다가, 멈추면 한쪽 벽에 하트, 다른 벽에 고양이가 나타난다"></a>

**[브라우저에서 바로 만들어 보기](https://tigerjk9.github.io/illusion-factory/?lang=ko)** (설치 없음)

</div>

모두 덩어리 하나입니다. 하나가 서로 다른 그림자 둘을 만듭니다. 원하는 그림자를 말하면 Claude가 윤곽을 그리고 덩어리를 계산합니다.

```bash
npx skills add tigerjk9/illusion-factory
```

그런 다음 이렇게 말해 보세요.

> 한쪽 벽엔 자전거, 다른 벽엔 "하나"가 비치는 조각을 만들어 줘. 등은 50 cm 거리야.

처음 쓰는 분은 [사용 안내](skills/illusion-factory/README.md)를 보세요. 준비할 것과 진행 순서, 인쇄하고 설치하는 법을 차례대로 적었습니다.

## 만들 수 있는 착시 세 가지

| | | |
|:-:|:-:|:-:|
| <img src="docs/shadow.gif" width="270" alt="그림자가 둘인 조각"> | <img src="docs/mirror.gif" width="270" alt="번진 그림 위에 둥근 거울을 내리면 고양이가 보인다"> | <img src="docs/stripes.gif" width="270" alt="줄무늬 필름을 밀면 멈춘 그림 속 사람이 걷는다"> |
| **덩어리 하나, 그림자 둘** | **거울만 읽는 그림** | **가만히 있는데 걷는 그림** |
| 3D 프린터용 STL | 거울 시트지를 감은 캔에 비춰 보는 PDF (A4, A3, 레터) | 종이와 투명 필름, 두 쪽 PDF |

어느 것을 만들든 `look.html`이 함께 나옵니다. 인터넷 없이 열어 조각을 돌리고, 거울을 내리고, 필름을 밀어 볼 수 있습니다.

## 평범한 부탁 두 개로 나온 것

<img src="docs/bicycle.png" width="760" alt="앞에서 보면 자전거인 흰 조각. 한쪽 벽에는 자전거, 다른 벽에는 I 위에 작은 하트가 얹힌 MIA가 비친다">

> 우리 아이 미아가 자전거를 정말 좋아해. 한쪽 벽엔 자전거, 다른 벽엔 MIA가 비치는 걸 3D 프린터로 뽑게 만들어 줘. 등은 50 cm 거리야. (영어로 부탁함)

자전거는 Claude가 직접 그렸습니다. 첫 판은 그 등 거리에서 M의 위쪽이 잘렸습니다. Claude가 증명 그림에서 그걸 보고 글자를 조금 낮추고 I 위에 하트를 얹었습니다. 마지막 검사 결과는 97.9%와 99.5%입니다.

<img src="docs/cat.gif" width="480" alt="줄무늬 필름 너머로 고양이가 생일 케이크 옆에서 폴짝 뛴다">

> 필름을 당기면 고양이가 폴짝 뛰는 생일 카드 만들어줘. 집 프린터는 600dpi야

## 스스로 검사합니다

착시처럼 보이는 것을 만들기는 쉽지만, 정말 되는 것을 만들기는 어렵습니다. 그래서 완성된 파일을 다시 읽어 따로 만든 코드로 시험합니다. STL에 등을 비추고, 인쇄할 종이를 거울에 비춰 보고, 필름을 한 점씩 밀어 봅니다.

| 주문 | 검사 결과 |
|---|---|
| 고양이와 하트, 통짜와 산호, 등 60 cm | 그림자 모두 99% 이상 |
| LOVE와 HATE, 글자 짝 네 덩이 | 99.7%, 99.6% |
| 착시와 공장 | 98.4%, 97.5% |
| 지름 66 mm 캔에 비춘 낱말 | 97% 닮음 |
| 여섯 장면 걷는 사람, 0.5 mm 틈 | 장면마다 90% 이상 |

그림자 수치는 바라던 넓이와 잰 넓이가 겹치는 비율입니다. 떠 있는 부분에 기둥이 필요하거나 등이 너무 가까우면 숨기지 않고 알려 줍니다. 검사하는 것은 파일이지 프린터가 아닙니다. 직접 뽑아 보셨다면 이슈에 사진을 남겨 주세요.

## 이런 걸 시켜 보세요

- 양쪽 벽에 우리 둘 이름이 하나씩 비치는 무드등 조각
- 80 mm 스테인리스 컵에 비춰야만 보이는 가족사진
- 필름을 당기면 고양이가 뛰는 생일 카드
- 두 그림자를 맞히는 수업용 퍼즐 열 개
- 나에게는 YES, 손님에게는 NO로 보이는 책상 장식

## Claude Code 플러그인으로 설치

```text
/plugin marketplace add tigerjk9/illusion-factory
/plugin install illusion-factory@illusion-factory
```

## Claude 없이 쓰기

Node 18 이상이면 되고 따로 설치할 것은 없습니다.

```bash
git clone https://github.com/tigerjk9/illusion-factory && cd illusion-factory/skills/illusion-factory
node scripts/illusion.mjs shadow --front cat --side text:하나 --airy 0.7
node scripts/illusion.mjs mirror --picture photo.png --cylinder 66
node scripts/illusion.mjs stripes --motion bird
```

`--help`를 붙이면 나머지 옵션이 나옵니다. 데모 화면도 `skills/illusion-factory/engine`의 같은 코드를 그대로 불러 씁니다.

## 라이선스

[MIT](LICENSE). 함께 든 글꼴 [검은고딕(Black Han Sans)](https://github.com/zesstype/Black-Han-Sans)은 [SIL Open Font License](skills/illusion-factory/assets/BlackHanSans-OFL.txt)를 따릅니다.

만든 사람: [닷커넥터(김진관)](https://tigerjk9.github.io/). 질문 중심 수업과 학습과학을 연구하는 초등 교사입니다.
