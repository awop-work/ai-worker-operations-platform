# test-audit-control-plane-batch-061 実行Summary

- Task: test-audit-control-plane-batch-061
- Worker: slot-2
- Attempt: d3046284-aa6c-431a-a794-aa423102c8ff
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:53:12.483Z

## 実行結果

静的調査: 12個のtest宣言、条件付き生成を除き12ランタイムケース。主分類はA=4、B=0、C=1、D=0、E=0、F=0、U=7。実行状況は価値と重複し、12件すべてにCI未実行のDが別途該当する。テスト実行はしていない。基準コミット926772ffe2e8b13644de942190671860012db6c7との一致は検証していない。

## 変更Path

- なし

## 検証

- 静的読取: CI workflow、package.json、3つのテスト出力tsconfig、compiled-test runner、対象テストおよび関連実装: 実施。テスト実行・ビルド・Git HEAD照合は未実施。

## Findings

- 報告（未検証）: CI実行状況: .github/workflows/ci.yml:33-39 → package.json:51-53のcheck/build/test:run:regular → scripts/quality/run-compiled-tests.ts:44-55,71-85,98-125の生成済み*.test.js探索。tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-104、tsconfig.repository-maintenance.json:28-37は対象を含まず、対象テストへの明示importも検索上ない。クリーンなCIビルドで対象は生成されず実行されないため全12件にDが重複する。残存distがある環境の実際の実行は未確認。
- 報告（未検証）: ループはtest登録の外ではなく各コールバック内にあるため追加ランタイムケースはない。tests/unit/auth-server-bootstrap.test.ts:336の6反復はfinalizer、finalizerExecution、finalizerAutomatic、finalizerAutomaticAcceptedVerification、finalizerAutomaticContinuation、undefined。:366は同5キー。:593は空文字、ftp URL、path付きHTTPS、userinfo付きHTTPSの4値。:611は3つの独立assert。1反復の失敗で後続反復は実行されない。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:336 — A（D重複）: production Prisma判定の偽クライアントで5種類の注入overrideを拒否し、overrideなしではremote fallbackに到達する。ポート検査やDB I/Oがないこととgetter読み出し順も検証。override拒否は本番依存境界の安全性に関わるが、読み出し順自体は実装詳細。src/auth/server-bootstrap.ts:1467-1476,1505。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:366 — C（D重複）: 非productionの不正な5ポートが設定エラーになることに加え、getterとメソッドの厳密な読出し順をassert。主たる差別化はprivateなアクセス順でリファクタリングに脆い。拒否自体には価値があり、削除前に別途その境界を保持する必要がある。src/auth/server-bootstrap.ts:1478-1482。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:381 — A（D重複）: requestとauditのauthenticateを異なる関数にするとcompositionが安全な設定エラーで拒否する。Browser認証境界の不整合を検出する。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:401 — A（D重複）: route公開キー、freeze、origin/secure、内部session・state・Prisma・鍵resolver等の非公開、null revokeのfalseおよび鍵未解決を検証。公開面および認証実装の漏出防止。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:423 — A（D重複）: 注入されたOAuth provider・identity upsertを狭いbridgeへ接続し、URL・authenticate・state発行/消費・identity upsert・session発行と有効期限・内部ID非公開を確認。DBとproviderはfakeで実OAuth/DBの保証ではない。OAuthと独自Sessionはrequirements/02-project-access.md:48-63に根拠。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:527 — U（D重複）: provider欠落とidentity upsert欠落の両方でoauth=null、routeの公開キーを検証。無効な部分構成を公開しない価値はあるが、同じcomposition入力・結果・故障をカバーする代替の有無は未確認。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:556 — U（D重複）: loopback HTTPの末尾slash除去と明示secure=falseを検証。runtime設定レベルの類似検査だけではこのprovider境界の重複とは断定できない。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:568 — U（D重複）: opaque material revokeがfalseを返し、fake Prismaのlookupとapplication-session目的のHMAC解決が各1回行われることを検証。統合配線の価値とmock呼出し詳細が混在し、代替検出の同一性は未確認。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:582 — U（D重複）: secureに文字列を渡すと共通の入力非露出設定エラー。外部入力防御の価値はあるが、この注入境界の独自性は未確認。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:593 — U（D重複）: 空、ftp、path、userinfoの4種のAPP_BASE_URLを拒否し共通の非露出エラーを確認。tests/unit/awop-02-01-auth-server-production-runtime.test.ts:254は別のproduction runtime入口でcredentialsを検査するが、provider入口・4入力すべての一致は示されないためBとはしない。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:611 — U（D重複）: 不正HMAC environment、不許可idleExpiryMinutes、非関数nowの3入力をそれぞれ共通設定エラーで拒否。入力境界の重複・独自性は未確認。
- 報告（未検証）: tests/unit/auth-server-bootstrap.test.ts:641 — U（D重複）: 既存の設定エラーをgetterから再送出すると同一エラーを保持し、無関係なエラーは非productionで抑止してroute.finalizerを未定義にする。src/auth/server-bootstrap.ts:1514-1519,1563-1566に対応。例外同一性は内部実装詳細、fail-closedな未公開には価値があり主分類を留保。
- 報告（未検証）: Aの判定は観察された境界と重要性に基づく暫定評価であり、リポジトリ全体に他の同一検出がないことまでは証明していない。B/Eに必要な完全一致の代替は確認できず、Fの互換性・動的参照の網羅的調査も行っていない。

## Follow-up

- Uの7件とAの独自性について、同一入口・入力・観測結果・想定故障を持つ代替テストを個別照合する。
- 対象をCIで実行する意図があるか確認し、ある場合はビルド対象追加とクリーンビルドでの発見・実行を別途検証する。
