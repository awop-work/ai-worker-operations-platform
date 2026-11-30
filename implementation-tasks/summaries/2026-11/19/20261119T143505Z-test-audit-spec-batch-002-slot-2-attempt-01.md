# test-audit-spec-batch-002 実行Summary

- Task: test-audit-spec-batch-002
- Worker: slot-2
- Attempt: f7f15fbd-3b56-45ea-98ef-8df6f9319202
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-19T14:35:05.327Z

## 実行結果

静的調査: 44個のtest宣言、通常登録71ケース。一次分類はA 69、U 2、B/C/D/E/F各0。ループの各展開を以下に明示する。Aは当該ケースの重要な検出対象を示す暫定的な保持判断であり、全リポジトリの完全な唯一性証明や実行成功の証明ではない。実行状態とテスト価値は別軸で重なり得る。

## 変更Path

- なし

## 検証

- 静的読取: clean-deploy.test.ts、package.json、tsconfig.deployment-tests.json、deployment workflows、関連requirementsおよびテスト宣言: 宣言・生成パラメータ・CIエントリを確認。テストやコマンドは実行禁止のため未実行。

## Findings

- 報告（未検証）: 実行経路: package.json:17 と tsconfig.deployment-tests.json:3-8 は対象をコンパイルし deployment/*.test.js を実行する。両workflowのvalidate jobは無条件に npm run test:deployment を指定する（.github/workflows/deploy-staging.yml:3-13,31-50、.github/workflows/deploy-production.yml:3-13,31-50）。PRは各paths filterに合致した場合、またはworkflow_dispatch時に対象となる。self-hosted runnerの稼働、前段の成功、実行結果は未確認。CI対象であることは毎PRで実行されることを意味しない。
- 報告（未検証）: 登録展開: scripts/deployment/clean-deploy.test.ts:845-1053 の environment=[staging,production]、:974 の priorRecordFailure=[read,parse,privilege]、:1007-1008 の transferFailure=[mkdir,scp] × cleanupFails=[false,true]。外側の通常14宣言×2=28、prior-record 1×3×2=6、migration-order 1×2=2、transfer-cleanup 1×2×2×2=8、計44ケース。ループ外27宣言=27ケース。after/afterEachはテスト宣言に含めない。
- 報告（未検証）: 以下、同一行で staging／production を併記した場合、それぞれ独立した生成ケースで同一分類。すべて scripts/deployment/clean-deploy.test.ts の行番号。
- 報告（未検証）: 846 staging、production: A — 旧hostで転送runtimeを使うpreflight成功、scpと実行ユーザーを確認。
- 報告（未検証）: 854 staging、production: A — 転送runtime改変をchecksumで拒否しsudo実行を防止。
- 報告（未検証）: 862 staging、production: A — 旧hostでbundled Node/npmによるmigrationと配備済みruntimeを確認。
- 報告（未検証）: 872 staging、production: A — archiveと異なるruntimeを拒否しservice切替前に停止。
- 報告（未検証）: 881 staging、production: A — preflightが.nvmrcのversionをremote側へ渡す。
- 報告（未検証）: 889 staging、production: A — preflightのlocal Node不一致をSSH前に拒否。
- 報告（未検証）: 898 staging、production: A — 不正な.nvmrcをpreflightのSSH前に拒否。
- 報告（未検証）: 907 staging、production: A — remote-preflightの直接入力で不正versionを拒否。
- 報告（未検証）: 914 staging、production: A — deploy wrapperが.nvmrc versionをremote commandに引き渡す。
- 報告（未検証）: 922 staging、production: A — deploy wrapperがlocal Node不一致をSSH前に拒否。
- 報告（未検証）: 930 staging、production: A — deploy wrapperが不正な.nvmrcをSSH前に拒否。
- 報告（未検証）: 938 staging、production: A — remote deployがNode version不一致をservice変更前に拒否。
- 報告（未検証）: 946 staging、production: A — remote deployが不正versionをsudo操作前に拒否。
- 報告（未検証）: 954 staging、production: A — inaccessible parent下の失敗retryで成功recordのbyteを維持し、失敗attemptとstageを保存。filesystemと権限はshimで模擬。
- 報告（未検証）: 975 staging/read、staging/parse、staging/privilege、production/read、production/parse、production/privilege: A — 成功record読取・parse・権限失敗の各条件で失敗attemptを残し既存成功byteの破壊を防止。
- 報告（未検証）: 992 staging、production: A — preflight/deployのmigration切替記述一致と、migration適用がlink切替に先立つことを確認。
- 報告（未検証）: 1009 staging/mkdir/false、staging/mkdir/true、staging/scp/false、staging/scp/true、production/mkdir/false、production/mkdir/true、production/scp/false、production/scp/true: A — 転送失敗時の元exit code、cleanup試行と成功・失敗、部分archive、無関係データ保護、remote deploy未実行およびSSH設定を検証。
- 報告（未検証）: 1055: A — inaccessible parentのmatching preflight recordを特権読み取りしdeploy成功。
- 報告（未検証）: 1065: A — clean staging成功時の設定確認から切替、restart、local/public health、成功recordまでの順序とstageを確認。
- 報告（未検証）: 1102: U — previous-release指定で成功・restart・health・recordを確認するが、:1065と同じ成功結果であり、旧release固有の結果や処理差は検証しない。入力境界が異なるためBと断定できない。
- 報告（未検証）: 1115: A — 同一artifact retryで既存releaseを削除・再展開せず再利用し内容を保持。
- 報告（未検証）: 1134: U — 同一commit・異なるartifactのidentity差はテストfixtureのcomputeArtifactDigest/writeArtifactManifestが生成した値で検証し、製品側のidentity生成を独立に証明しない。両deploy成功は検証するが一意な製品故障の検出力は未確定。
- 報告（未検証）: 1151: A — 既存release内容改変をactive/inactive両条件で拒否、切替・削除なし、元の成功recordと改変ファイル保持。1登録内で2条件。
- 報告（未検証）: 1184: A — 既存releaseの余分なfileを完全tree比較で拒否し切替せず保持。
- 報告（未検証）: 1204: A — 既存releaseのsymlink target改変を拒否し切替せず保持。
- 報告（未検証）: 1226: A — configuration欠落で展開・切替・再起動・healthを阻止し失敗stageを記録。
- 報告（未検証）: 1244: A — Control PlaneのSafety Worker設定欠落を名指ししconfiguration失敗を記録。
- 報告（未検証）: 1262: A — DB secret欠落でmigration・切替・restartを防ぎ未検証互換性を記録。
- 報告（未検証）: 1285: A — local health失敗時、成功recordなし、以降のhealth中止、service停止とrollback skipped。
- 報告（未検証）: 1300: A — 検証済みprior Web releaseへのhealth失敗後rollback、symlink、health、監査stage。
- 報告（未検証）: 1316: A — rollbackしたprior releaseのbundled runtimeの実体を保持。
- 報告（未検証）: 1334: A — application restart失敗時に検証済みprior releaseへrollback、失敗stageとhealthを記録。
- 報告（未検証）: 1348: A — Control Planeでschema互換確認後のみprior releaseにrollbackし、migration reset/resolveを行わない。
- 報告（未検証）: 1364: A — pending migration適用後のhealth失敗で互換性未確認ならrollbackせずservice停止。
- 報告（未検証）: 1381: A — pendingなしでもprior schema不互換ならrollbackしない。requirements/10-deployment-and-quality.md:140 は互換性不明時の停止継続を要求。
- 報告（未検証）: 1402: A — 実行前migration status、prior service停止、forward apply、切替、health後再確認およびrecord各stageの順序と状態。DB/systemctlはstubであり実DBの保証ではない。
- 報告（未検証）: 1463: A — migration apply失敗時は切替せず部分適用状態unknownを記録。
- 報告（未検証）: 1498: A — prior Control Plane service停止失敗でmigrationを開始せずnot-attemptedを記録。
- 報告（未検証）: 1522: A — migration後status確認失敗で状態unknown、service停止、rollback抑止とstageを記録。
- 報告（未検証）: 1542: A — 成功済みprovenanceをpreflightと失敗retryで保存し、別attemptのstale preflightを拒否。
- 報告（未検証）: 1573: A — OAuth credentialの読取不可でpreflight configuration失敗、後段操作を阻止。値自体は評価しない。
- 報告（未検証）: 1586: A — workflow内preflightがbuildより前にある静的確認と、configuration失敗時のbuild marker・切替阻止、失敗record。実際のActions実行は模擬。
- 報告（未検証）: 1632: A — migration tree不一致時、preflightがbuild marker・切替を阻止し失敗stageを記録。workflowのstep順序も静的確認。
- 報告（未検証）: 1680: A — schema model fileの変更・削除でpreflight manifestのchecksumが変化する。1登録内で変更と削除を確認。
- 報告（未検証）: B/Eについて、同じ入力境界・観測結果・故障を満たす具体的代替を確認できず指定しない。C/Fも証拠不足、DもCI条件が常に不成立とは示せないため指定しない。対象は主にbash subprocessとSSH/sudo/DB/service shimを使うため、実SSH・実権限・実DB・実systemdの保証や費用はこの監査では検証していない。
- 報告（未検証）: 提示された会話開始時commitはbaseline 9ce6c957の短縮形と一致するが、現在のHEADやworking treeを独立確認する手段は利用していない。baselineからの後続変更の有無は未検証。過去の監査分類は参照していない。

## Follow-up

- Aの厳密な唯一性・重複最適化は、関連deployment testsとの境界ごとの比較と実行証拠を追加して確認する。
- Uの2ケースについて製品側の期待動作・独立した検出対象を確認する。
- 現在のHEADと対象ファイルの差分、self-hosted CIの実行履歴を別途確認する。
