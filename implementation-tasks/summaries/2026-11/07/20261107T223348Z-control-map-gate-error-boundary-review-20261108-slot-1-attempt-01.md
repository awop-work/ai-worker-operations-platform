# control-map-gate-error-boundary-review-20261108 実行Summary

- Task: control-map-gate-error-boundary-review-20261108
- Worker: slot-1
- Attempt: 89f921c6-b283-4fe8-8472-d2fc8f4b7332
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-07T22:33:48.081Z

## 実行結果

読み取り専用レビューを完了した。対象ソースの SHA-256 は指定値と一致した。組み込み Error への置換は可能だが、code や name だけで内部失敗を識別すると、現在の発行元識別が失われる。トランザクション内では識別可能な例外を送出し続ける必要がある。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/map-change-approval-gate-repository.ts: 指定値 9c7015152451f693af4257d5f3eb4e675f343f881082ae1d1b0372353eaa6d9a と一致。
- 指定された src、tests、要件、対象 Ticket とスキルの静的調査: 完了。制約に従いテスト、実 DB、外部接続、Git mutation は実行していない。

## Findings

- 報告（未検証）: 現状: [map-change-approval-gate-repository.ts](../../[local path omitted] は 3 種の code と固定 message を定義し、同ファイルの 49–65 行で Error に code を付け、name を MapChangeApprovalGateRepositoryError に設定する factory と guard を公開する。[error-family.ts](../../[local path omitted] の WeakSet が発行したオブジェクトの同一性を確認する。公開 factory を呼べない依存が code/name を模倣しても guard は通らない一方、公開 factory を呼べる依存が作成した Error は受理される。
- 報告（未検証）: 現状: 入力は transaction 前に inputRecord、ProjectContext、candidate、任意 ID、日付の順で検証される。identifier、リストの重複・長さ、candidate と target の kind、project 一致、reason の整合、approver role、evidence の project と一意性などが不正なら INPUT_INVALID になる。ProjectContext と ID parser の例外も INPUT_INVALID に変換される。通常の検証エラー以外の予期しない例外は transaction 前の catch の対象ではない。[map-change-approval-gate-repository.ts:141](../../[local path omitted]
- 報告（未検証）: 現状: デフォルト runner は Serializable transaction を使用する。まず project と gate ID で findUnique し、ID の明示がなく未発見のときだけ、同 project/task の OPEN・OTHER を openedAt 降順、ID 昇順で読み、対象 Change Set に一致する最初のものを再利用する。既存 row は project、task、kind、status、closedAt、target の順に検査し、失敗時は STATE_CONFLICT。history が配列でない、または 4096 件超でも conflict。更新は project、ID、OPEN、読み取った version を条件とする updateMany で、count が 1 以外なら conflict。新規時は version 0 で create する。[map-change-approval-gate-repository.ts:408](../../[local path omitted]
- 報告（未検証）: 現状: transaction 内の既発行 Error はそのまま再送出し、その他の code が P2002 または P2034 の値は STATE_CONFLICT、それ以外は STORE_UNAVAILABLE に変換する。Prisma code は構造的に読み取るため、依存が P2002/P2034 を模倣した場合は現在も conflict に分類される。JSON 化に伴う INPUT_INVALID も transaction 内で発生し得る。transaction runner 未設定かつ $transaction がない場合は構築時に STORE_UNAVAILABLE。transaction-bound 版は外側の transaction をそのまま使い、独自の rollback 境界を作らない。[map-change-approval-gate-repository.ts:335](../../[local path omitted]
- 報告（未検証）: 静的 consumer: 指定された src と tests の検索では、この factory、guard、code 定数の外部 import は見つからず、guard は当該ファイルの rethrow だけで使われる。unit test は文字列 code を直接検査する。[map-change-approval-reader.ts:1214](../../[local path omitted] は approval が必要な場合に repository を呼び出し、結果または例外を伝播する。専用 DB test は transaction-bound 版を使用する。指定範囲外の動的 consumer や公開契約は確定できない。
- 報告（未検証）: 未実装の提案: 組み込み Error を直接生成し、各 createOrUpdate 呼出しで所有する Error の同一性を transaction 外の catch で確認する方式を検討できる。内部失敗ごとに code、message、name を保持し、必要な helper に呼出し固有の識別手段を渡す。code/name の比較だけでは依存が内部失敗を偽装できるため不十分。既存の公開 factory/guard は静的 consumer がないことと公開契約を確認したうえで整理する。各失敗点の throw、Serializable 境界、findUnique→条件付き findMany、guard の順序と回数、CAS と P2002/P2034 の分類を維持する。明示 outcome を使う場合も、mutation 後に発生し得る失敗を transaction callback の正常 return に変換すると commit され得るため、rollback が必要な失敗は callback 外へ例外として伝播させる。外側 transaction の rollback は呼出元が例外を伝播させることに依存する。
- 報告（未検証）: 既存検証: [awop-08-09-map-change-approval-gate-guards.test.ts](../../[local path omitted] は入力判定順、既存 row guard の短絡、target の読み取り回数、CAS、履歴保持を確認する。[awop-08-09-c0-map-change-approval-version.test.ts](../../[local path omitted] は専用 DB 上で transaction-bound gate の新規保存と返却・再提出履歴を扱い、最後に意図的に外側 transaction を rollback する。これは repository 失敗時の rollback や競合分類そのものの証明ではない。
- 報告（未検証）: 変更後に必要な検証: 既存 unit の順序・CAS に加え、入力と history の失敗、count 0、P2002/P2034、その他 DB 例外、構築時の transaction 不在、内部 Error の name/message/code、同じ code/name を持つ依存由来 Error の分類を確認する。新規・再利用・明示 ID／自動検索の読み取り順も維持する。専用 DB では実際の競合と、書込み後に失敗した際に部分更新が残らないことを検証する。実 DB の同時実行挙動と rollback は今回未検証。

## Follow-up

- なし
