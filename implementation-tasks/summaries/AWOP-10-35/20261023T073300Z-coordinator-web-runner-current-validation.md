# AWOP-10-35 Web・Runner統合検証

- Worker: coordinator
- Attempt: 現在のローカル差分の統合確認
- Outcome: Web・Runnerの対象検証成功、親Ticketの最終受入は未完了
- Execution Repository: web / runner
- Updated At: 2026-10-23T07:33:00Z

## 実行結果

WebのC3・C9・C10を含む同じSourceで、Lint、production型検査、rootテスト103件、Next webpack build、追加render compiler、nestedテスト553件が成功した。fail・skip・cancel・todoはいずれも0。現在の変更対象5ファイルが実行済みコピーと一致することを別の型検査済み検証ツールで確認した。Web fingerprintは`d2f14f4678f57a29478e92c533ed459bb1e30b91f3747caa0307af83e2d08084`。

Runnerは既存のFinalizer16件とTransport3件を通常CIの収集へ追加し、全966件中965 pass、0 fail、既存の任意の署名済みApp fixture不足による1 skipを確認した。package.json以外の407 trackedファイルと追加VM moduleは、先に成功したIntegration243件・Native buildの入力と一致した。package metadata変更後の未署名bundle生成、directory検証、実DMG検証も成功した。Runner fingerprintは`f1c839b64b03886b227040ae509b770bf2eb82cc7c44ab4b618c394ca4051163`、DMG SHAは`857a383c553a2dff9ac05d57633a8afe4aa7b397577049b3f75578c98ea823ac`。

## 変更Path

このCoordinator確認による製品Source変更はない。対象変更は各子TicketのScopeに記録した。既存のNode更新と他者差分は保持した。

## 検証

- Web: `npm run check`、既存render compiler、既存nested collectionを専用Sourceコピーで実行。現在のSourceと実行済みコピーの一致、raw test summary、既存Node/package/lockの保持を独立に確認。
- Runner: 新Unit collection、未署名bundleとdirectory/DMG検証を実行。現在のpackageが実行済みコピーと一致し、変更がUnit scriptへの2 glob追加だけであることを確認。成功済みの同一runtimeに対するIntegration・Nativeは繰り返していない。
- 使用環境: Node24.22.1、実際のnpm11.19.1、既存依存。依存追加・外部取得はしていない。

## Findings

Webは既存のNodeNextとBundler/JSXの診断責務を維持した。単純なProgram統合は異なるimport・JSX診断を変えるため採用していない。CIの変更は、2回目のCompilerをインストール済みの同じentrypointへ直接起動する1行だけ。独立レビューでも実際のsymlink・package metadata・実行entrypointの一致を確認した。

同じSource・依存、専用HOMEとoffline npm cacheを使い、各回の出力を消して旧→新を3回交互に計測した。

| 方式 | wall秒 | user CPU秒 | system CPU秒 |
| --- | --- | --- | --- |
| 旧npx | 12.06 / 10.24 / 10.97 | 19.01 / 18.05 / 18.37 | 1.18 / 0.86 / 0.89 |
| direct Node | 9.80 / 9.86 / 14.36 | 17.85 / 17.82 / 18.94 | 0.75 / 0.74 / 0.95 |

平均wallは11.09秒→11.34秒で、安定した時間短縮は確認できなかった。全6回の生成ファイルのパス・内容SHAは一致し、root15ファイル・nested52ファイルを維持した。OS page cacheは制御していない。Hosted CIの短縮率へ換算しない。

## Follow-up

Control PlaneのDBテスト整理、登録、統合検証を継続する。実行結果とJevによる正式受入は区別し、閾値未満の結果を受入済みに書き換えない。Hosted最終CI、Commit・Push・PR投稿・Merge、署名公証、Guest実機検証はこの記録の成功範囲に含まれない。WebのNode harnessも実Browserのhydration・focusを保証しない。
