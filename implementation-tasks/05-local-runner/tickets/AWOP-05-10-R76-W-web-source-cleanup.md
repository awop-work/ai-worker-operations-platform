# AWOP-05-10-R76-W: Webの必要な未公開差分を残す

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：975a3faafe581e8a4404a2d62f481eb1c2705152
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.2人日
- 対応要件：親R76のSource整理、requirements/03-request-contract.md
- 依存：AWOP-05-10-R74-W、AWOP-05-10-R75（DONE）。CP固定入力Contractで局所検証可

## Write Scope

- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.tsx`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `dist/local-source-cleanup/`（sanitized判断handoff）

## 目的

回答済み質問を会話から失わない既存未公開変更だけ残し、重複や古いmetadataを処分対象にする。

## 受け入れ条件

- [x] 回答済み質問のAPI parse、createdAtと会話timeline、回答済み表示と再回答拒否を元の未公開Sourceから必要な範囲だけ戻す。CP入力固定Contractと同じoptional answeredQuestionsを使い、未回答・回答済みのID重複を拒否する。
- [x] 最新R75のproject-maps等とR74認証/質問回答の受入Sourceを維持する。依存lockfileに古い差分を戻さない。
- [x] 6 reviewファイルの個別判断を記録し、必要Sourceが作業ツリーにある。package-lock差分は現行integrity追加を優先する。
- [x] 対象test、typecheck、対象lint、diff check成功。Mockの局所成功と実API/DB/native画面確認を区別する。

## Coordinator確認

attempt1を回収、5ファイルの実差分・回答前再取得・回答済み再選択拒否・アクセス喪失時のstate消去をレビュー。6判断と最終checksum一致を確認し、sanitized Report/handoffを acceptance-artifacts/local-source-cleanup-r76/web/ に保持して_accept。局所43件pass/0fail/0skip、typecheckと対象lint成功。lockfileとR75領域の差分なし。実API/DB/native画面は未確認で、本TicketのSource選別受入を未公開機能の本体受入とは扱わない。

## 入力とGate

仕様root acceptance-artifacts/branch-refresh-20261006/2026-10-05T15-54-05.754Z/web/files/。review-diffs.jsonは入力minus/currentplus。既存編集の選別復元のみ、新しい機能・推測要件を追加しない。Source clean、全Worker IDLE、CP R76-Cと非重複Repo。CP Contractは入力に存在するcreatedAt/optional answeredQuestionsで局所Mock検証する。R76-Cの本体DB未検証をWeb成功で代替しない。

入力read-only、削除はCoordinator。普通checkout、Commit/Push、外部API、実メッセージ、他Repo、Sessionには触れない。handoffに個別残す/処分と理由、変更file checksum、局所結果を残す。
