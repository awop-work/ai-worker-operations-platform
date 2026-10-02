# AWOP-09-22-C5-D3: 受領したCLIからTask判断回答を送る

- 状態：DONE
- 親：AWOP-09-22-C5
- 所有Repository：awop-runner
- 優先度：P0
- 見積もり：1人日
- 依存：AWOP-09-22-C5-D2（DONE）。D1の実Server接続は最終結合時に確認
- 対応要件：requirements/05-local-runner.md §11、requirements/06-task-assignment.md 明示再開

## 目的

受領した同じCLIの担当者が提示された追加判断へ明示回答し、Serverの受付結果を経て既存の明示再開へ進む。新しい判断種別・UI・自動許可・自動再開を追加しない。

## Write Scope

- `src/runtime/cli-task-coordinator.ts`
- `src/runtime/cli-task-coordinator-state.ts`
- `src/runtime/cli-task-transport.ts`（既存HTTP Clientの同回答接続のみ）
- `src/runtime/task-decision-answer-http.ts`（必要な場合の限定adapter）
- `src/runtime/cli.ts`（同回答入口の接続のみ）
- `src/runtime/main.ts`（同回答の通常起動接続のみ）
- `package.json`（ローカル受入済みProtocol利用のみ）
- `package-lock.json`（同依存固定のみ）
- `tests/unit/awop-09-22-c5-d3/`

## 受け入れ条件

- [x] D2の型付きrequest/resultを既存DECISION_REQUEST通知・提示選択肢・本人Sessionへ結び付けて送受信する
- [x] 無回答・不正選択・拒否・stale・通信失敗を許可にせず、同操作再送と異内容再送を区別する
- [x] 利用者の明示入力から回答し、Server受付前に判断済みへ変更しない。回答受付と既存の明示再開を分離する
- [x] 通常のRunner起動経路へ接続し、型検査と対象テストでJournal／回答／拒否／再送を確認する
- [x] API受入結果と未実施の実Server結合を区別し、秘密値や会話全文を出力しない

## Coordinator Handoff

D2はDONE、永続Protocol packageとchecksumはD2 Ticket正本。取得前に実体確認、外部通信なしでローカル利用する。D1のServer routeは現在 `POST /api/runner/v1/tasks/decision` を実装中、D2 Parserのrequest/resultを用いる。正式契約の正常／拒否を固定Portで先行確認でき、D1受入後にC5で実Serverへ接続する。仮のServer、Request conversation流用、DB直接回答を作らない。

既存cli-task-coordinatorのdecisionPendingとCLI task resumeの接続を読み、必要な最小回答入口だけ補う。Runnerが選択肢を解釈して勝手に許可・取消し・再開しない。Control Planeは正式Task状態と再開条件の所有者。既存Role・設定・通知種別・Git操作を増やさない。

C5 HarnessはREVIEWでSource予約を解放済み、変更しない。標準Runnerの既存09-21／22差分を保持。Branch切替・stash・Commit・GitHub操作なし。Node24明示Pathと既存依存を利用。局所検証だけ行い、実Providerの新規送信・Claude導入はしない。ローカル絶対Pathを公開依存・Commitへ残さない。

## READY確認

D2型付き契約とArtifact受入済み、正常／拒否の固定Portで先行可能。D1とRepository／Scope非重複。実Server回答→再開→Finalizerは親C5へまとめ、単体成功を親完了としない。

## 実Path照合

Workerは既存HTTP Clientの実Path cli-task-transport.tsへ回答を追加した。当初のcli-task-http.tsというPath記載を既存所有ファイルへ訂正。Scopeの機能範囲は変わらず、Server受付前の判断解除・自動再開は追加していない。

## Coordinator受入

attempt01 completed Reportをcollect。型付きrequest/resultとJournal通知の一致、受付前のdecisionPending保持、無効選択／古いSession／異内容再送／通信失敗、通常Shell復元と回答HTTP接続をSourceおよび対象6件・近接24件成功で照合。回答受付は既存resumeとは別操作、自動許可・自動再開は追加していない。型検査・Compile・diff check成功。全体Testのloopback EPERMはsandbox由来で本Ticket局所結果と区別。実Server接続はD1受入後の親C5に残す。ローカルProtocol固定は公開前に正式Revisionへ置換し、現ローカルPathをPRへ送信しない。
