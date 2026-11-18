# status-guards-acceptance-audit-20261102 実行Summary

- Task: status-guards-acceptance-audit-20261102
- Worker: slot-2
- Attempt: 2535cfae-c75a-4955-9a43-233cc9969fba
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T15:15:11.356Z

## 実行結果

静的調査で、独立した判定の分割漏れを確認した。Finalizer の再読と Session の短絡評価には対象テストがある。7ファイル全体と元のソースとの差分を網羅的には照合できていないため、監査は部分完了とする。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された7ソースと2テスト>: 現在の各ファイルのハッシュを取得した。
- git diff および指定範囲の静的調査: 一部の現行ソース、差分、テスト、要件を確認した。テスト、DB、ネットワークは実行・使用していない。

## Findings

- 報告（未検証）: 分割漏れ: src/control-server/workflow/execution-validity.ts:919、:945、:955、:972 の各ヘルパーは、Project、Task、Claim、Runner、Session、Generation、期待 ID、attempt の独立した照合をそれぞれ結合したままにしている。呼出し側を分割しても各ヘルパー内部は残る。評価順と restoreRebind の条件付き対応を維持して個別判定にする必要がある。これは依頼に対する未完了であり、これだけを根拠に実行時の認可不具合とは断定できない。
- 報告（未検証）: 分割漏れ: src/control-server/runner-transport/runner-authentication.ts:495 の ownerForRunner は Runner の存在、失効状態、owner ID の妥当性を一つの式に結合している。同ファイル:1129 は Generation 値の妥当性と現在 Generation の照合を結合している。短絡順と既存の authenticationFailed を保って分けられる。
- 報告（未検証）: 分割漏れ: src/control-server/persistence/project-dashboard-read-model-reader.ts:930 の Repository 候補は Project ID と status、:949 の Runner 指定判定は Runner ID と revoked status を結合している。同ファイル:951 以降の別の Runner フィルターは既に個別判定へ変更されている。SQL の where 条件ではなく、取得後の独立した識別・状態判定が対象となる。
- 報告（未検証）: 分割漏れ: src/control-server/persistence/runner-finalizer-command-queue.ts:596 と :599 は、それぞれ Runner の存在と失効状態、現在 Generation の存在と一致を結合している。同ファイル:753 は既存 Result ID と digest の異なる照合を結合している。Session と command identity の分割と同様に評価順と返却値を維持できる。
- 報告（未検証）: テスト範囲の不足: tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:484 は Membership の Project ID と user ID の不一致、および後続 permission 読取りの停止を検証するが、指定テスト内では Project 不在や Membership 不在・非 ACTIVE・leftAt 設定時の失敗を直接検証する assertion を確認できなかった。他のテストファイルは今回の読取範囲外であり、全体で未検証とは断定しない。

## Follow-up

- 残る独立判定を対象範囲内で分割し、上記 Dashboard の失敗ケースを既存テストで補う。単一値の型・範囲検証、status と日時の整合、SQL フィルターは機械的に分割しない。
- Finalizer の command mismatch は src/control-server/persistence/runner-finalizer-command-queue.ts:719 で restoreGeneration を再読し、Generation 不一致を優先する。tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2090 は payloadDigest 不一致時と Generation 自体の不一致時の reason と読取回数を検証する。Session の各フィールドは同テスト:1924 で最初の不一致までしか読まれないことを検証する。これは静的なテスト内容の確認であり、テスト実行結果ではない。
- Coordinator が報告した unit 171/171、DB 19/19、typecheck、lint および manifest は外部証跡として扱った。この調査では再実行していない。静的レビューだけでは DB 競合、実行時の Production wiring、テスト結果を確立できない。
- 現行 SHA256: src/control-server/runner-transport/runner-authentication.ts f21881f6e10e42a2b214f43cd272b068a38a526d415646adc5129dd3dc842d84; src/control-server/persistence/human-gate-decision-repository.ts d81b4a7273c7635595c583973f9984cddbcdafd958907e3c2decb4005fa373f9; src/control-server/persistence/repository-ownership/repository-ownership-repository.ts db0b605142a853d2d0969e3a68482978af4263bdd0f5c09a89db82d1bc8e86c7; src/control-server/persistence/project-dashboard-read-model-reader.ts 0c82ba5e665c9698ba560f9e22c83e90ed8a2ecbd68b71658021dd51a12e4439; src/control-server/persistence/project-dashboard-read-model-mapping.ts 914e96ac9459734c480755bd24e63e3734fc31f795a919aad38b43229f2b94ed; src/control-server/persistence/runner-finalizer-command-queue.ts 57a893e8d767a4aaf7669dee9a7156983618cc9969f71c4a012d0ace1c7723bf; src/control-server/workflow/execution-validity.ts f89af1f37f1bd682b83cb08261d6d0b610d72fb9ae0757751ab3f3b48af14c61。
- 現行テスト SHA256: tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts 2579cb6db170331f5211fa7236f2418b145b47e2a84ab2be8c6aaa5e3bdb5254; tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts 49c338902b0a9ad0cbe38690afa948b377c06af3b658f01bd2ea39898810b2c8。
