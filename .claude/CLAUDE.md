# illusion-factory 를 고칠 때

- 엔진은 `skills/illusion-factory/engine/`에 있고 바깥 라이브러리를 넣지 않는다. Node와 브라우저에서 똑같이 돈다. 데모(`index.html`, `site/`)는 엔진을 복사하지 않고 그대로 불러 쓴다.
- `prove.js`와 `lookInMirror`, `lookThroughFilm`은 만드는 쪽 계산을 가져다 쓰지 않는다. 다 만든 파일을 다시 읽어 따로 재야 증명이 된다.
- `views.js`의 함수는 통째로 문자열이 되어 오프라인 HTML에 들어간다. 함수 밖의 이름을 쓰지 않는다.
- 데모 글을 고치면 `site/ko.js`도 함께 고친다. README는 영어와 한국어를 같이 고친다.
- 고친 뒤 `npm test`와 `claude plugin validate --strict .`를 돌리고, 새 모양은 `proof.png`를 눈으로 본다.
- 공개 저장소다. 열쇠, 이메일, 개인 사진을 넣지 않는다.
