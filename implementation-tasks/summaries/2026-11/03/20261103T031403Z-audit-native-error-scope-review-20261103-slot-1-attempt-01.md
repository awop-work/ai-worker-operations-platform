# audit-native-error-scope-review-20261103 実行Summary

- Task: audit-native-error-scope-review-20261103
- Worker: slot-1
- Attempt: 957bc899-be08-48b5-b242-e7a89f31833e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:14:03.096Z

## 実行結果

Auditルートと指定された永続化境界を調査した。ルートのHTTP応答は例外コードではなく処理段階で決まる。一方、永続化のシリアライゼーション競合の再試行と、指定範囲外の汎用コード利用者は、単純なError置換の前に確認が必要。

## 変更Path

- なし

## 検証

- 指定されたread scope内のrg、find、ファイル読取: 実施。テスト、DB、ネットワーク接続、ファイル変更は契約に従い未実施。

## Findings

- 報告（未検証）: 確認事実: src/control-server/audit/audit-event-query.ts:36-79,220 はinvalid、unavailable、invariantを発行済みの装飾Errorとして作成する。入力検証はinvalid、保存データやProject不一致はinvariant、ポートやvisibility resolverの欠落・失敗はunavailableを発生させる。同ファイル:822-824のguardは既知のquery Errorを保持し、未知の例外をunavailableに変換する。
- 報告（未検証）: 確認事実: src/app/api/projects/[projectId]/audit/route-implementation.ts:280-338,383-386,411-465 は認証とPROJECT_VIEW認可、Project・ユーザーの結び付きを検証する。検索入力のparse失敗は400、検索・visibility・serializeの失敗や異なるProjectの結果は503。src/app/api/projects/[projectId]/audit/[auditEventId]/route-implementation.ts:48-91 では対象なしまたは非公開は404、処理失敗やProject不一致は503。いずれもquery/storeの例外codeを参照していない。
- 報告（未検証）: 確認事実: src/control-server/audit/audit-event-query.ts:756-801,842-890 はProject公開以外にresolverを要求し、resolver失敗・不正な返値・未知のsubjectを拒否する。可視結果がlimitに達するまでページを読み、別Projectや重複IDを拒否する。これらをError置換で緩めてはならない。
- 報告（未検証）: 確認事実: src/control-server/persistence/audit-event-store.ts:123-148,201-322 はtransaction不正、Project不在、不変条件違反、書込失敗を区別し、DB例外の詳細を隠す。P2034またはP2010内の40001は発行ErrorのWeakSetで再試行可能と記録され、isSerializationConflictが判定する。同ファイル:315-316は既知のstore Errorを再包装せず通す。read側:345-425はDB読取失敗と正規化時のinvariantを区別し、Project複合キーで詳細を読む。
- 報告（未検証）: 確認事実: tests/load/database-fair-dispatch-cancel-diagnostics.ts:38-66 はstore guardを使い安全な診断kindとcodeを出す。対応テストはtests/load/database-fair-dispatch-cancel-diagnostics.test.ts。tests/unit/audit-event-query.test.tsとtests/unit/audit-event-store.test.tsはguard、code、競合シグナル、機密情報の非露出を検証する。型別名AuditQueryErrorとAuditStoreErrorもそれぞれqueryとstoreで公開されているが、指定範囲外の利用は確認できていない。
- 報告（未検証）: 提案: query側は入力検証、ポート呼出し、正規化・visibilityの各境界を分け、期待される分類が必要な箇所では明示的な判別可能な結果値を渡す。予期しない例外は境界で機密情報を含まない直接の組込みErrorに変換する。HTTP側は現行の処理段階別400、403、404、503を維持できる。例外のmessage、cause、装飾プロパティや発行済み集合による分類は使わない。
- 報告（未検証）: 提案: store側はProject lock、入力・sequence検証、DB read/writeの失敗境界を保持し、競合の判別は生のPrisma例外を受け取るtransaction再試行境界へ移すか、明示的な結果値として渡す。どちらが最小かは指定範囲外の呼出し経路の確認後に決める。DB詳細をそのまま外へthrowする案や、競合を通常のwrite failureに一律変換する案は安全な置換とはいえない。
- 報告（未検証）: 想定される変更対象は2つの対象実装、上記unit・diagnosticsテストと必要な呼出し側。関連検証対象はtests/integration/awop-09-10-audit-ingress-search.test.ts、tests/integration/awop-09-10-audit-event-store.test.ts、tests/integration/awop-09-01-production-composition/production-composition.test.ts。ルート自体の変更が必要かは最終設計次第であり、現時点では必須とは判断できない。
- 報告（未検証）: 未解決: 指定read scopeにはstoreを呼ぶ他のproduction persistence・transaction実装や共有の汎用例外処理が含まれない。したがって、別名import、文字列code判定、isSerializationConflictの本番呼出し、公開aliasの全利用者を網羅したとは判断できない。

## Follow-up

- 全利用者と再試行経路の確定には、control-planeのsrc内で対象モジュールのimport、公開alias、対象code文字列、isSerializationConflictおよび汎用code判定を読み取り検索する範囲の追加指定が必要。
