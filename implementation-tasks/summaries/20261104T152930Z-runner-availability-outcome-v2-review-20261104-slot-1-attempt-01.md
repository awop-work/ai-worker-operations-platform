# runner-availability-outcome-v2-review-20261104 実行Summary

- Task: runner-availability-outcome-v2-review-20261104
- Worker: slot-1
- Attempt: bf9c0ca0-ecdd-4964-a7f7-4801a6d0cdea
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T15:29:30.967Z

## 実行結果

指定範囲を読み取り専用でレビューした。前回の2件の指摘は、コード上は解消されている。savepointの失敗も通常の拒否へ変換されない。ただし、実DBでの挙動と、read scope外の変更済みfixtureは確認できず、受け入れ条件の全体判定は未完了。

## 変更Path

- なし

## 検証

- 指定範囲のソース、差分、テスト、要件および前回Summaryの読み取り: 実施。契約に従いテスト、実DB、ネットワーク接続は実行していない。
- 実装者Summaryに記載された型検査・unit test・lint・git diff --check: 成功と報告されているが、今回のレビューでは再実行していない。Prisma／PostgreSQL検証は実装者も未実施と報告している。

## Findings

- 報告（未検証）: 前回P1はコード上解消: src/control-server/runner-transport/runner-availability.ts:200 で認証拒否を値として伝え、src/app/api/runner/v1/availability/route-implementation.ts:15 で401に変換する。tests/unit/runner-availability-module-boundary.test.ts:34 は認証、Availability、HTTPを独立ロードし、実verifierを呼ぶ。ただしcredential検索結果は空のfakeであり、実credentialのHMAC照合・失効・期限切れを通るテストではない。
- 報告（未検証）: 前回P2はコード上解消: 両routeは明示的なREJECTEDのみ403／404／409に変換し、例外は503にする。tests/unit/runner-availability.test.ts:193 はdevice側の書き込みフェンス依存先、tests/unit/runner-availability-module-boundary.test.ts:21 はWeb GETの依存先から偽装メッセージを投げ、503を確認する。
- 報告（未検証）: 通常経路: src/control-server/runner-transport/runner-availability.ts:172 のreadはowner、接続の鮮度とgeneration、credential、cleanupを確認する。changeはrunnerフェンス後にowner、version、setupを確認してPAUSEDへ更新する。deviceは認証、runnerとowner、membership・repository・binding、RECONCILE時のsessionとgenerationの順に確認し、最後に状態を更新する。同一状態のdevice再送は更新せず成功する。automatic-initial-analysis.ts:55 はOKかつAVAILABLE／READYのみを受け入れる。指定されたconsumer範囲では未更新のconsumerを確認していない。
- 報告（未検証）: savepoint: runner-availability.ts:147 は操作前に作成し、非OKではrollback後にreleaseする。作成・rollback・releaseの失敗はsavepointFailedにより再試行や通常拒否への変換を通らず例外として伝播する。operation内の競合は最大3回試行し、最終的な特定のPrisma競合だけが409になる。commit時の競合も再試行されるが、最終commit失敗はcallbackCompletedにより409へ変換されず例外となる。
- 報告（未検証）: 検証上の具体的な不足: tests/unit/runner-availability.test.ts:174 のfakeはSQLの呼び出しと一般Errorによる503を確認するだけで、書き込みフェンスが取り消されたこと、Prismaのエラー型、競合を伴うcommit再試行、その後の結果は確認しない。tests/integration/runner-availability.test.ts:39 は専用DB設定がなければskipされ、今回実行していないため、実際のrollbackやロックを証明しない。
- 報告（未検証）: 触れられた条件の分割は従来の判定順を保っており、追加の動作変更は確認できなかった。一方、savepoint失敗とcallback完了の2フラグを使う例外経路は複雑であり、特に競合型エラーとcommit失敗を区別する実DB検証が必要。
- 報告（未検証）: 親R30は完了判定していない。実装者SummaryにあるSetupのrollback Symbolとlegacy認証エラーは未完了として残る。

## Follow-up

- 専用PostgreSQL／Prisma環境で、フェンス後の拒否によるrollback、savepoint各操作とcommitの失敗、競合時の再試行、認証失効とのraceを検証する。
- 実credential行を使う独立モジュールHTTPテストで、不一致・失効・期限切れの401とDB／時計／HMAC障害の503を確認する。
- 実装者Summaryに挙げられたtests/task-assignment/web-self-receipt-fixture.tsとtests/fixtures/task-workflow-continuity.tsは今回のread scope外のため、許可された範囲で別途確認する。
