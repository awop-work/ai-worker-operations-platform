# review-bootstrap-wiring-dec03c 実行Summary

- Task: review-bootstrap-wiring-dec03c
- Worker: slot-1
- Attempt: 8e9fc4bb-fa3e-4518-a4f4-852eb0570be9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:14:23.112Z

## 実行結果

固定版のソース上、Rustの標準起動でDashboardと役割ルートの組み立て欠落は確認されませんでした。旧版のruntime ownerはPrisma clientを受け取って組み立てに渡しますが、その標準入口で実際にroot clientを生成する呼び出し元は指定範囲外のため確認できません。

| 条件・入口 | 確認した組み立て | 欠落の判定 |
|---|---|---|
| 旧26d9455: Prisma root | rootと判定され、必要な永続化delegateが揃えばDashboardを自動生成。固定版テストはDashboardとrolePermissionの存在をassert | 組み立て上の欠落なし。標準入口のroot生成は未確認 |
| 旧26d9455: transaction facade | Dashboardは自動生成されず、rolePermissionは組み立てられるとテストがassert | 意図された開発・試験用条件。製品入口の欠落とは判定できない |
| 旧26d9455: Dashboard明示注入 | 有効な依存を非root facadeへ注入できる。rootへの注入または不正な依存は設定エラー | 開発・試験用の組み立て。標準入口の要件ではない |
| Rust 81a55d6: --local-preview | Browser認証鍵が構成され、DB・schema等の起動条件を満たせばBrowserStateを作り、Dashboard・役割・Project作成ルートを接続。鍵なしではそれらを接続しない | 条件付き接続。鍵なしpreviewの未接続はコード上の条件であり、直ちに製品欠落とは判定できない |
| Rust 81a55d6: --serve | Browser認証鍵などを必須とし、正常起動時はpreviewと同じlocal_routerにBrowserStateを渡す | Dashboard・役割・Project作成ルートの組み立て欠落は確認されず |

今回確認したのは固定コミットのソースと既存の実測記録であり、起動やテストの再実行はしていません。ルートが接続されることは、全データ条件で正常応答することを保証しません。

## 変更Path

- なし

## 検証

- git show 26d9455:<指定された旧実装・テスト>: Dashboardのroot判定、facade、明示注入およびruntime ownerのclient受け渡しを静的に照合。
- git show 81a55d6:<指定されたRust main.rs・http.rs・browser.rs>: 起動引数、認証鍵条件、BrowserState生成とルートのmergeを静的に照合。
- 指定parity資料の読み取り: 既存のHTTP実測と、その実行条件を確認。新規実測は行っていない。

## Findings

- 報告（未検証）: 根拠: 旧版のsrc/auth/server-bootstrap.ts:838,1639はPrismaClientの識別、transaction IDの不在、必要メソッドをroot判定に使い、rootへの明示Dashboard注入を拒否する。tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:414は3条件をassertしている。これらはgit show 26d9455の行番号。
- 報告（未検証）: 根拠: 旧版src/auth/server-runtime-owner.ts:395,531はcreatePrismaClientの戻り値をprovider compositionへ渡す。factoryの実体は今回のread scopeに含まれないため、標準入口でrootが供給されることは未確認。
- 報告（未検証）: 根拠: Rustのcrates/awop-control-plane/src/main.rs:49,78,195,267およびhttp.rs:151は、両起動モードが同じrouterを使い、BrowserStateがある場合にDashboard・roles・Project creationをmergeすることを示す。行番号はgit show 81a55d6のもの。
- 報告（未検証）: 既存実測の別件: docs/migrations/rust/2026-11-30-parity/task-detail-replay-and-recovery.md:5とtask-plan-dashboard-roundtrip.tsvでは、特定の有効なタスク本文に対して旧版200、Rust版503が記録され、対照本文では両版200。これは接続自体の欠落とは別の表示差であり、今回再現していない。

## Follow-up

- 旧製品の標準入口を確定するには、指定read scopeを拡張してcreatePrismaClientの本番呼び出し元を確認する必要がある。
- 既存記録のDashboard表示差の現況を判断するには、許可された既存試験環境で対象条件を再現する必要がある。
