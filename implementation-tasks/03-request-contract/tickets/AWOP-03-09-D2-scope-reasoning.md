# AWOP-03-09-D2: マップによる対象必要性の判断

- 状態：DONE
- 優先度：P1
- 見積もり：0.75人日
- 対応要件：利用者追加指示、AWOP-03-09
- 対応AC：該当なし
- 依存：AWOP-03-09-D0

## 目的

Supervisorが関連Repositoryと変更対象を区別し、対象を広げる前に根拠を示す。

## Write Scope

- `src/runtime/request-intake-conversation.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/unit/request-intake-scope-assessment.test.ts`
- `tests/integration/awop-09-21-c3-runner-conversation.test.ts`

## 受け入れ条件

- [x] Context 3の実在Mapを使い、各候補を評価する。CHANGE_REQUIREDだけを対象にし、未変更時に達成できない条件を示す。単なる関連性で追加しない。
- [x] 未確定・Map不足・根拠不足はCLARIFYINGとする。旧Context 1/2は新Mapの存在を装わない。
- [x] Aのみ変更／A+B変更／B参照のみ／不明／捏造参照／古い参照の関連検証を行い、ファイル変更やTask作成を自動実行しない。

## 検証

関連Test、型検査・Lint・diff check。外部AIを使った実データ実行はしない。
