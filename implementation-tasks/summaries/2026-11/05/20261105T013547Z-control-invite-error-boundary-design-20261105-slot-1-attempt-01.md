# control-invite-error-boundary-design-20261105 実行Summary

- Task: control-invite-error-boundary-design-20261105
- Worker: slot-1
- Attempt: 375539c4-435b-4cd9-87a5-dbd327ed1961
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T01:35:47.571Z

## 実行結果

Invite の主要な呼出元、失敗分類、再発行・受諾のトランザクションを調査した。built-in Error を直接使う移行方針は示せるが、既存テストが要求する例外オブジェクトの同一性と、registry を削除する条件の両立には未解決の制約がある。実装・テスト実行・ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 指定された read_scope のソース、テスト、要件、先行 Summary、関連 Skill の読み取り: 静的調査を実施。ネットワーク、DB、実装、テスト実行は行っていない。

## Findings

- 報告（未検証）: 観察: requirements/02-project-access.md:52 と requirements/12-acceptance-scenarios.md:263 は、再発行前の招待の失効、一回限りの参加、受諾時の状態・期限・発行者権限の確認を要求する。
- 報告（未検証）: 観察: src/control-server/persistence/invite-repository.ts:33–94 は input、scope、store、invariant の code と field を付けた Error を defineErrorFamily で生成・認識する。identity 認識は同ファイルの parseContract:262、transition の catch:712、issue の catch:752 で使われる。指定 scope 内で production caller にこの code や identity を分岐する箇所は見つからず、tests/unit/invite-repository.test.ts:294 は内部分類と identity を直接検証している。
- 報告（未検証）: 観察: production の repository 利用は invite-lifecycle.ts:325, 343 と invite-acceptance.ts:225 の composition を中心とする。lifecycle は issue、reissue、revoke、decline、expire、token lookup、confirmation-code mail 用 read を使用し、acceptance は transaction-bound read と accept を使用する。API route は lifecycle／acceptance の outcome を分類し、repository code を直接公開しない。例えば src/app/api/projects/[projectId]/invites/route-implementation.ts:264–271 は例外と INPUT_INVALID／CONFLICT を別に処理し、accept route:123–136 も例外と CONFLICT を区別する。
- 報告（未検証）: 観察: 再発行は認可・token 発行後、Serializable transaction 内で既存 PENDING を read、revoke または expire し、replacement 作成、検証、Audit append を順に行う。メール送信は commit 後である（src/control-server/invite/invite-lifecycle.ts:434–521）。旧招待の更新後に replacement または Audit が失敗したとき、例外を transaction callback の外へ伝播させなければ部分更新が commit される。
- 報告（未検証）: 観察: 受諾は session、招待、発行者権限を確認後、確認コードを検証・消費し、招待と発行者権限を再確認してから Invite 更新、Membership 作成、Audit append を行う（src/control-server/invite/invite-acceptance.ts:259–380）。消費後の競合や ALREADY_MEMBER はローカル Error の同一性で rollback し、外側で outcome に変換する。REJECTED／EXHAUSTED は通常 return であり、その確認コード側の動作を一律 rollback に変えない。
- 報告（未検証）: 提案: repository の decorated error family、code 定数、factory、registry を削除し、入力・scope・store・invariant の必要箇所で固定された安全なメッセージの new Error を直接 throw する。既存の入力検証順序、field の扱い、clock、保存行の検証、null による stale／不許可結果、定数時間照合、CAS、Serializable と transaction-bound client は維持する。通常の invalid 値を新たな result 型へ全面移行する必要はない。
- 報告（未検証）: 提案: issue は DB create の失敗と作成後の保存行検証の境界を分け、transition は callback 内の DB 操作と保存行検証を区別しつつ例外を callback 外へ伝える。P2034 の null 変換を先に維持し、callback 外の transaction 自体の失敗は store Error にする。単純に catch 内で全 Error を store Error に置換すると、更新後の invariant failure の分類が失われる。外部公開の outcome と rollback を維持するため、lifecycle と acceptance の transaction 境界やローカル rollback Error は変更しない。
- 報告（未検証）: 未解決: tests/unit/invite-repository.test.ts:550–570 は validator が投げた同じ repository-family Error をそのまま返すことを要求する。registry、decorated error、および identity recognition をすべて削除しながら、任意に注入された当該 Error の同一性を厳密維持する方法は確認できていない。この内部テスト契約を廃止できるかの判断が必要。また catch の分割は、異常な getter や validator が投げる値の store／input 分類と field 伝播を変え得るため、実装前後の差を明示して検証する必要がある。
- 報告（未検証）: 検証提案: fake の grouped run では tests/unit/invite-repository.test.ts、invite-lifecycle.test.ts、invite-acceptance.test.ts と関連 confirmation-code／route fake を同一 snapshot で実行する。既存の descriptor 評価順と先行書込み rollback（invite-repository.test.ts:673）、更新後の不正行 rollback（:701）、再発行と Audit failure（:724）を維持し、code／identity の assertion は合意した内部契約に合わせて更新する。受諾では消費後の再確認失敗、accept null、ALREADY_MEMBER、Membership／Audit failure と外部 outcome を確認する。
- 報告（未検証）: 検証提案: 専用 Test DB で tests/integration/awop-02-05-invite-lifecycle、tests/integration/invite-confirmation-code-route.test.ts、および対象 Invite read integration を grouped 実行し、再発行時の旧招待・新招待・Audit、受諾時の確認コード・Invite・Membership・Audit の原子性、競合と発行者権限失効を確認する。必須 DB test の skip は成功扱いしない。実装後は repository 対象型検査、対象 lint、git diff --check と CI 条件を確認する。具体的な実行コマンドは package.json と CI の確認が未完了のため確定していない。

## Follow-up

- 内部テストが固定している repository-family Error の同一性を廃止可能か判断する。
- 実装担当は catch 境界の変更による異常値の分類・評価順を確認し、package.json と CI に基づく具体的な grouped コマンドを確定する。
