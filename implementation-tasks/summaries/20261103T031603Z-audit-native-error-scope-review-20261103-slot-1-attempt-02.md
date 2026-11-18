# audit-native-error-scope-review-20261103 実行Summary

- Task: audit-native-error-scope-review-20261103
- Worker: slot-1
- Attempt: f74551b0-71b2-4d36-b196-50d36512206e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:16:03.945Z

## 実行結果

読み取り専用で Audit query、store、route と直接・汎用 consumer を調査した。Query の HTTP 応答は処理段階で決まり、Store の serialization conflict は transaction 境界まで保持する必要がある。単純な Error 置換は再試行や汎用 code 判定を変えるため安全ではない。

## 変更Path

- なし

## 検証

- src、tests、requirements の rg・sed による読み取り専用調査: 実施。テスト、DB、ネットワーク接続、ファイル変更は契約に従い実施していない。

## Findings

- 報告（未検証）: 【観察】src/control-server/audit/audit-event-query.ts:43,220 は INVALID・UNAVAILABLE・INVARIANT の装飾 Error を生成する。入力検証、永続化結果の不変条件、visibility resolver の欠落・失敗が主な発生元。:822 の guard は query 自身の Error を保持し、それ以外を UNAVAILABLE に変換する。型別名 AuditQueryError は同ファイルで公開されるが、src 全体の検索では直接・別名の production consumer は見つからなかった。
- 報告（未検証）: 【観察】両 Audit route は query error の code を HTTP 分岐に使わない。src/app/api/projects/[projectId]/audit/route-implementation.ts:420 とその auditEventId 子 route:40 は、認証・認可と入力検証後、検索・取得・可視性・シリアライズの失敗を 503 にする。入力不正は 400、認可拒否は 403、対象が存在しないか非表示なら詳細は 404。Project 不一致は 503 であり、空結果や 404 に変えてはいけない。
- 報告（未検証）: 【観察】audit-event-query.ts:750 は Project 不一致、未知の subject 分類、不正な resolver 結果を失敗させ、resolver がないか失敗した場合も公開しない。検索ではページを進めながら可視な結果を集め、重複 ID と Project 越境を拒否する。requirements/03-request-contract.md:128,140 は承認前 Request の非公開と承認後に公開対象の監査情報を共有する境界を示す。
- 報告（未検証）: 【観察】src/control-server/persistence/audit-event-store.ts:123 は project scope、transaction、不変条件、read、write の Error を生成する。:129-149 は P2034 または P2010/meta.code 40001 を判定し、DB 詳細を隠した write Error を WeakSet に登録する。:205-322 の Project 行ロック、sequence 取得、create から発生した競合が対象。search/read は projectContext で絞り、read は複合キーを使う。
- 報告（未検証）: 【観察】src/control-server/task-assignment/task-state-repository.ts:47,1624,1654,1724 は store の isSerializationConflict を直接 import し、transaction を再試行する。特に cancel は Audit append を transaction に含む。store Error の型別名 AuditStoreError 自体に production consumer は見つからないが、型や guard 名だけの検索ではこの再試行依存を検出できない。
- 報告（未検証）: 【観察】汎用 code consumer も影響範囲である。src/control-server/project-access/project-member-removal.ts:91,163 は P2034 を version conflict に変換し、src/control-server/request/request-api.ts:417 は P2002 を conflict に変換する。src/control-server/runner-transport/task-transport.ts:227,317,328 は許可リスト内の code を診断に使い、Audit store code は既定で UNCLASSIFIED。src/control-server/persistence/command-outbox/command-result-repository-support.ts:114,127 は P2002 判定と store failure への変換を持つ。生の Prisma 例外を Audit store からそのまま再送すると、既存の秘匿された write failure と異なる制御・診断になり得る。
- 報告（未検証）: 【観察】tests/load/database-fair-dispatch-cancel-diagnostics.ts:61 は store guard と code を診断に使用し、対応 test は factory を直接使用する。tests/unit/audit-event-query.test.ts と tests/unit/audit-event-store.test.ts も code・guard・偽装 error・競合判定を検証するため、単なる production import の削除では完結しない。
- 報告（未検証）: 【提案】最小の一体スコープは audit-event-query.ts、audit-event-store.ts、実際に retry 情報を受け渡す transaction 所有側、および該当 tests。Query は validation、port 呼び出し、変換・visibility の catch 範囲を整理し、各失敗箇所で直接 built-in Error を投げる。route は既存の処理段階による応答と認可・Project・visibility 検査を維持する。例外の message、cause、instanceof による業務分類は導入しない。
- 報告（未検証）: 【提案】Store の書き込みは transaction rollback を維持しつつ、各 transaction 実行ごとに独立した明示的な結果または制御情報で retryable conflict を transaction 所有者へ渡す設計にする。競合判定は Prisma 境界で行い、外向き失敗は直接 built-in Error として扱う。共有可変状態や Error registry を使わず、P2034 と P2010/40001 のみを既存の回数・終端動作で再試行する。store と task-state-repository の接続だけで十分かは、各 Audit append transaction 所有者の実装時確認が必要。
- 報告（未検証）: 【提案】検証対象は tests/unit/audit-event-query.test.ts、tests/unit/audit-event-store.test.ts、tests/load/database-fair-dispatch-cancel-diagnostics.test.ts、tests/integration/awop-09-10-audit-event-store.test.ts、tests/integration/awop-09-10-audit-ingress-search.test.ts と、cancel の transaction retry・route の認証／可視性を扱う既存 tests。競合と非競合、retry 上限、rollback、偽装 code、Project 越境、非表示・resolver 障害、DB 詳細非露出を振る舞いで確認する。

## Follow-up

- 実装前に各 Audit append の transaction 所有者と汎用 catch を追跡し、競合シグナルを明示的に渡す必要がある全経路と load diagnostics の代替表現を確定する。
