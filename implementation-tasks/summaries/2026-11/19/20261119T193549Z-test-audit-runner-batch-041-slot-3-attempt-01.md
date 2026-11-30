# test-audit-runner-batch-041 実行Summary

- Task: test-audit-runner-batch-041
- Worker: slot-3
- Attempt: dc748c6e-b32c-48d8-b83c-b4c94cff7091
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:35:49.992Z

## 実行結果

静的な独立監査: 2ファイルに18のtest宣言、通常18 runtimeケース。A=18、B=0、C=0、D=0、E=0、F=0、U=0。テストは実行していない。Aは各ケースの契約・障害検出価値に対する判断であり、すべてのアサーションや実装詳細の保持を推奨するものではない。実行条件と価値は重複し得る。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連Ticketと実装: 18宣言を確認。テスト実行、外部接続、変更は行っていない。

## Findings

- 報告（未検証）: 対象と数: tests/unit/awop-05-10-r7-dmg-distribution.test.ts は8宣言・8ケース、tests/unit/awop-05-11-c2-production-host.test.ts は10宣言・10ケース。ループ生成のtest登録やデータ駆動登録はない。production-host:181のループは1ケース内で unissuedBoundary={} と {...boundary} の2入力を検証するもので、runtimeケース数を増やさない。
- 報告（未検証）: 実行経路: package.json:15,21-23、tsconfig.test.json:7、.github/workflows/ci.yml:17-18,72-76 より、両ファイルはコンパイル後unit globに入り、PR/main CIはmacOS ARM64を指定する。CI実行結果は未確認。DMG:163,207,244,276,310は非Darwinでskip、DMG:127-135のFinder属性の一部アサーションも非Darwinでは実行されない。production-host:83,115は非Darwinまたはboundary生成不能時にskipする。CIが必ずboundary生成可能とは確認できず、ユニットテストにはintegration側のskip数ゼロ検査（ci.yml:89-95）はない。これらの条件付き実行とAの価値評価は両立する。
- 報告（未検証）: DMG tests/unit/awop-05-10-r7-dmg-distribution.test.ts:76 A — 0、117 MiB、1 byteの容量と負値拒否を検査。配布容量不足の再発および余白・入力境界を検出する。Ticket implementation-tasks/05-local-runner/tickets/AWOP-05-10-R7-C3-dmg-distribution.md:55-60 は実payloadでの容量不足を記録。厳密な数値全ての必要性は別途検討可能。
- 報告（未検証）: DMG :120 A — コピーされたmanifest・host内容・CLI symlink、Applicationsリンク、元配布物の非変更を検査。DarwinではさらにFinder表示と元配布物のhidden非変更を検査。Ticket R7-C3:16,40-44の配布導線と入力保持を検出。CI実DMG検証（.github/workflows/ci.yml:100-119）は異なる境界であり完全な代替とは判断しない。
- 報告（未検証）: DMG :163 A — Darwin限定、chflags失敗を注入し安全なエラー、一時コピー削除、元の表示属性維持を確認。失敗時のリソース回復と配布元保護を検出。
- 報告（未検証）: DMG :193 A — zipを指定したmanifestをDMG payload生成が拒否することを確認。配布形式混同の入力境界で、:120の正常系とは異なる。
- 報告（未検証）: DMG :207 A — Darwin限定、検証失敗とdetach非busy失敗の両方をAggregateErrorに保持し、パスを表層エラーに出さず、再試行せずmountを残す。Ticket R7-C3:66-68の失敗保持と安全なcleanupの境界。
- 報告（未検証）: DMG :244 A — Darwin限定、検証失敗後のdetach成功時に元の検証原因を保持し一時mount親を削除する。:207のdetach失敗時残置とは異なる回復条件。
- 報告（未検証）: DMG :276 A — Darwin限定、detachがbusy後に成功した場合の再試行、検証失敗の保持、mount親削除を確認。:244の即時成功とは異なる一時障害回復。
- 報告（未検証）: DMG :310 A — Darwin限定、detachが常にbusyなら試行を5回に制限し、両失敗を保持、パスを表層エラーから除外しmountを残す。:276の回復成功とは異なる継続障害の安全性。
- 報告（未検証）: production-host tests/unit/awop-05-11-c2-production-host.test.ts:46 A — 所定のtest-only VM起動引数の受理と不変性、空引数・異なるfixture・余分な引数・空host path・非配列の拒否を確認。test-only境界を狭める入力検証。
- 報告（未検証）: production-host :83 A — Darwinかつboundary生成可能な場合、test-only VM実行期限30秒と、起動前のdescendant観測がPIDを伴わずUNAVAILABLEになることを確認。src/runtime/installed-vm-task-boundary.ts:94-102,190-225の停止観測fail-closedおよび固定期限の回帰を検出。条件次第でskipし得る。
- 報告（未検証）: production-host :115 A — Darwinかつboundary生成可能な場合、固定VM gateの接続、偽造・コピーboundaryの拒否、credential/project認可呼出し、既定egress拒否とrepository command限定を確認。偽造2入力は同一test内。反射や参照同一性など実装寄りのassertもあるが、認可と安全な構成という重要な観測を含む。
- 報告（未検証）: production-host :258 A — SIGTERM後にclaimが1回で止まり、serviceとRemote Cancelが停止・切断されることを検査。完全なorder配列には実装順序への過剰拘束の可能性があるが、同時shutdown自体はTicket AWOP-05-11-C2:40,63の契約。
- 報告（未検証）: production-host :458 A — taskとRemote Cancelが1回の接続で同じ有効Sessionを使いclaimすることを、別Sessionをstale扱いするfake transportで確認。Session競合と認証済みフローの回帰を検出。
- 報告（未検証）: production-host :579 A — runInstalledRunnerServiceを直接呼び、登録済みserviceが接続・Task claimまで進むこととstartup diagnosticを確認。名称のmain entrypointそのもの（runRunnerProductionEntrypoint）は呼んでいないため、main/native経路の検証とはみなさない。診断配列の完全一致には実装詳細も含まれる。
- 報告（未検証）: production-host :737 A — 登録state読込例外を注入し、bootstrapのfail-closedと診断からの例外詳細の除外を確認。情報漏えい防止の異常境界。
- 報告（未検証）: production-host :757 A — 許可されたcredential pause reasonが診断に出ること、bootstrap失敗とURL非表示を確認。:809の未知reasonとは別入力・観測結果。
- 報告（未検証）: production-host :809 A — 未知credential pause reasonを汎用reasonへ置換し、入力詳細を診断に出さないことを確認。:737の登録state例外ではなくcredential理由のallowlist境界。
- 報告（未検証）: production-host :861 A — 実Gitの一時repositoryとfile binding storeを使い、登録済みserviceがclaim、binding再公開、Worktree作成、Result送信まで到達し、欠落VM hostではDISABLED/os-boundary-unavailableになることを確認。これは正常なTask実行成功のテストではない。実Git境界を含むが、同じ入力・Worktree・結果を十分検出するunit代替を特定できないためEとはしない。
- 報告（未検証）: B/Eを示す同一境界・同一故障の具体的な代替は確認できなかった。DのCI上で決して実行されない条件、Fの互換性・動的参照を含む廃止証拠も確認できない。分類は各ケースの最低1つの重要な検出に基づき、完全な独占性や全面重複不存在を証明するものではない。
- 報告（未検証）: 仕様上の留意点: requirements/05-local-runner.md:167には初期リリースからDMGを除外する記述が残る一方、対象Ticket R7-C3:14-18,51-53は利用者の明示決定に基づくDMG化と要件改訂を記載する。現行仕様間の整合は別途確認が必要だが、これだけで既存DMGテストをFとは判断しない。
- 報告（未検証）: baseline: 会話冒頭のgit状態にある最新commit短縮ID ceec19c は指定baseline ceec19caf5a86c11c8bd5c9709473338aa5586aeと接頭辞が一致する。現在のHEADや作業ツリーを独立に検証する実行手段は使っておらず、その後の変更の有無は未確認。以前の監査分類は使用していない。

## Follow-up

- 現行要件のDMG除外文とR7-C3の変更決定の整合を、仕様正本の管理者に確認する。
- CI実績を別途確認し、production-host:83,115の条件付きskip頻度を把握する。
