# draft-rollback-candidate-v3-review-20261103 実行Summary

- Task: draft-rollback-candidate-v3-review-20261103
- Worker: slot-1
- Attempt: 988ed45e-25b4-43fa-8987-7dd520b6537d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T04:25:16.642Z

## 実行結果

候補パッチのトランザクション順序と指定範囲の呼び出し元をレビューした。専用の transaction-bound Factory は Supervisor への提供を防ぐが、公開 Factory の transaction runner 経由で同じ境界を迂回できる。実 PostgreSQL・並行実行と、指定範囲外を含む全 production wiring は未検証。

## 変更Path

- なし

## 検証

- shasum -a 256 [local path omitted] 指定された SHA-256 と一致。
- 指定パッチ、snapshot、現行 Request repository、および対象 Ticket・要件の静的照合: 実施。契約に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: [P1] Transaction ownership の境界を公開 Factory から迂回できる。snapshot の src/control-server/persistence/contract-draft/contract-draft-repository.ts:1108 は任意の runTransaction を受け取りながら、Supervisor が要求する saveFromSupervisorResult を公開する。呼び出し元が外側の transaction を実行する runner を渡すと、同メソッドは Draft の保存後、外側の commit 前に返る。src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:364 はその戻りを受けて acceptedResults に登録するため、後に外側の transaction が rollback されても ACCEPTED／REPLAY が残り得る。専用 Factory のメソッド削除とそのテストは、この公開経路を検出しない。推奨: transaction runner を受け取る内部 Factory と、commit を所有する公開 Factory を分離し、外部 transaction に結び付いた repository が Supervisor ingress port を公開できないようにする。
- 報告（未検証）: 観察: request-repository.ts:412 の明示的な遷移拒否は Request 更新前に返り、contract-draft-repository.ts:1039 は Draft INSERT より前にそれを受け取る。通常の save は拒否を例外に変換し、transaction-bound save でも外側の transaction callback まで例外を伝える。呼び出し元が例外を握りつぶさない限り、先行する外側の書き込みも rollback 対象になる。
- 報告（未検証）: 観察: Request 更新後の Draft INSERT 例外および transaction／commit 例外は PRE_WRITE_REJECTED に変換されず、withStore の例外経路を通る。Supervisor はその失敗を persistenceFailures に記録し、無書き込みとみなした再試行を許さない。既存の同一 operation／candidate の再利用と duplicate 判定は遷移より前に維持されている。
- 報告（未検証）: 観察: createTransactionBoundContractDraftRepository の戻り値には saveFromSupervisorResult が型上も実体上もなく、Supervisor の構築時検査も欠落を拒否する。指定範囲内の production caller、src/control-server/request/request-intake-result-ingress.ts:371 は引き続き save を使う。変更された integration fixture は owned Factory を使うが、その fake $transaction は rollback を実装していない。
- 報告（未検証）: 観察: 新しい unit test は OPEN 拒否時の更新・INSERT 不実行、INSERT 失敗時の fake rollback、外側の先行書き込みの fake rollback を検査する。既存の曖昧な永続化失敗テストは書き込み後の例外を再試行しないことを検査する。新しい独自例外クラスや複雑な条件分岐は確認されなかった。

## Follow-up

- 公開 Factory の transaction runner 経由でも Supervisor が commit 前に受理できないことを、外側の rollback を含む回帰で確認する。
- 専用 PostgreSQL で OPEN 拒否、INSERT 失敗、外側 transaction の rollback、commit 失敗時の扱いを検証する。Request 更新と Clarifying の追加・解決、同一 operation の同時保存について競合試験を行う。
- 指定 read scope 外の production composition は確認できていないため、境界修正後に全呼び出し元と型検査を確認する。
