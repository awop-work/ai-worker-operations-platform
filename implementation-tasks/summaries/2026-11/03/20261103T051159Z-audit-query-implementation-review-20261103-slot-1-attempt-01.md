# audit-query-implementation-review-20261103 実行Summary

- Task: audit-query-implementation-review-20261103
- Worker: slot-1
- Attempt: 78c1ffba-28d1-4be5-970b-0b6c538affbe
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T05:11:59.034Z

## 実行結果

指定された query とテストのスナップショットを照合した。認可、Project 分離、HTTP 応答に関する実行可能な回帰は確認できなかった。別の store には現在の Git HEAD との差分があり、serialization conflict retry が未変更とは確認できない。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定されたスナップショットの query とテスト>: 両ファイルの SHA-256 は契約に記載された値と一致。
- diff -u <スナップショット> <現在の query とテスト>: 読み取り専用で比較。テストや DB は契約に従い実行していない。
- git diff -- src/control-server/persistence/audit-event-store.ts: 現在の Git HEAD に対して store の変更を確認。指定スナップショット内の store は閲覧対象外のため、スナップショット時点との差分は確認できない。

## Findings

- 報告（未検証）: query の入力検証、可視件数に基づくページ取得、重複検出、Project 境界、resolver の判定処理は、指定スナップショットとの比較で維持されている。例外の表現は変更され、以前は invariant として伝播した重複、別 Project の行、不正な resolver 結果などが、query 内の catch を通る場合は unavailable に変わる。HTTP route はこれらをいずれも 503 にするため、確認した範囲では HTTP 応答の回帰はない。根拠: src/control-server/audit/audit-event-query.ts:793、src/control-server/audit/audit-event-query.ts:836、src/control-server/audit/audit-event-query.ts:873。
- 報告（未検証）: route は不正なパラメータや検索条件を 400、認証・認可拒否を 403、存在しない詳細または閲覧不可の詳細を 404、依存先や resolver の失敗を 503 に対応付ける。別 Project の結果も 503 として拒否する。根拠: src/app/api/projects/[projectId]/audit/route-implementation.ts:255、src/app/api/projects/[projectId]/audit/route-implementation.ts:356、src/app/api/projects/[projectId]/audit/route-implementation.ts:411、src/app/api/projects/[projectId]/audit/[auditEventId]/route-implementation.ts:42。
- 報告（未検証）: 既存の focused test は検証、可視性、ページ取得などのシナリオを維持し、失敗、別 Project、重複のケースが追加されている。tests/integration/awop-09-10-audit-ingress-search.test.ts:124 はメモリ内の Prisma 代替を使うため、このテストだけでは実 PostgreSQL の検索、ページング、競合を検証できない。
- 報告（未検証）: src/control-server/persistence/audit-event-store.ts:127 には Git HEAD に対して新しい serialization conflict 判定と内部 retry signal があり、書き込み失敗の処理も変更されている。これは store が未変更であるという確認を妨げる事実であり、この差分だけから retry の不具合は断定できない。

## Follow-up

- store のスナップショットまたは対象変更の明確な比較基準と、retry 呼び出し元の調査範囲を指定し、serialization conflict retry の維持を別途確認する。
- 実 PostgreSQL を使う既存の必須検証の結果を確認する。
