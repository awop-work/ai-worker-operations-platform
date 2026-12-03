# migration-source-verdict-006 実行Summary

- Task: migration-source-verdict-006
- Worker: slot-3
- Attempt: 1165fc60-8e13-4fcf-bb0d-85ebf95c506e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:46:12.830Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを部分照合した。13ファイルすべてについて確認できた責務と配布側の候補を記載したが、全分岐と呼出経路の照合は完了していないため、対応の確定は保留とした。配布側の確認済みVM起動経路は testOnly 構成であり、通常起動での接続は未確認。

## 変更Path

- なし

## 検証

- git cat-file -e 84ab9b8^{commit}; git cat-file -e f25d5bc^{commit}: 両固定コミットを確認。製品・テストの実行はしていない。
- git show / git grep: 指定範囲の旧ソース、配布Rust側の候補と一部呼出元を読取専用で確認。全分岐の比較は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/execution/task-execution.ts:79、197、202 | 配布:crates/awop-runner/src/execution/lifecycle.rs:36、crates/awop-runner/src/execution/vm_fixture.rs:244、crates/awop-runner/src/runtime/installed_vm_task.rs:411 | 旧は起動・実行・cleanupの時間切れを区別し、worker event不正や配送失敗で停止する。配布側はVM実行と結果投影を持つが、各停止原因、イベント配送、未解放時の全副作用の一致には両実行経路の分岐照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/runtime/installed-vm-task-boundary.ts:81、190、234、285 | 配布:crates/awop-runner/src/main.rs:606、crates/awop-runner/src/runtime/installed_vm_task.rs:60 | 旧はtest-only VMに子孫観測とresource gateを接続し、観測不能なら起動を拒否する。配布側もtestOnly VM構成とprobeを接続するが、子孫観測の失敗時と通常起動における有効化条件の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/security/egress-address.ts:74、209、234、302、369、393 | 配布:crates/awop-runner/src/security/egress_address.rs:52、101、119、178、218、250 | ホスト正規化、IPv4・IPv6分類、禁止アドレス、DNS回答の正規化と重複除去に対応候補がある。NodeとRustのIP解析差や不正入力の全分岐、利用経路を照合する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/security/egress-connection.ts:123、163、247、327、360 | 配布:crates/awop-runner/src/security/egress_connection.rs:83、119、212、228、247 | 旧はDNS回答を検査して接続先を固定し、固定先経由で要求する。配布側に同名の処理群はあるが、resolver失敗・混在回答とrequesterの接続保証を全分岐比較する必要がある。確認したRust src内検索では外部呼出元を確認できていない。
- 報告（未検証）: 5 | 保留 | 旧:src/security/egress-policy.ts:224、270、373、443 | 配布:crates/awop-runner/src/security/egress.rs:66、85、137、crates/awop-runner/src/runtime/installed_vm_task.rs:462 | 旧はrepository・provider別の許可先と目的を検証する。配布側にポリシー構築・判定があり、確認済みVM経路はrepositoryの空許可先を渡す。provider許可先、拒否理由、実通信への接続は追加照合が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/security/process-group.ts:338、524、660 | 配布:crates/awop-runner/src/process/supervisor.rs:93 | 旧はプロセスグループ起動、子孫観測、段階的停止と停止不能時のblockerを扱う。配布側にProcessGroupと停止結果があるが、観測不能・脱出した子孫・シグナル失敗時の副作用と呼出元の一致は未確認。
- 報告（未検証）: 7 | 保留 | 旧:src/security/process-isolation.ts:194、285、318、443、516 | 配布:crates/awop-runner/src/security/environment.rs:51、105、183、259、crates/awop-runner/src/runtime/installed_vm_task.rs:345 | 旧は秘密環境変数を拒否し、許可環境とworktree内パスを制約する。配布側にも環境構築と所有worktreeの再検証・パス解決がある。環境キー一覧、リンクや欠落パスの分岐を個別比較する必要がある。
- 報告（未検証）: 8 | 一部欠落 | 旧:src/security/provider-permission.ts:313、385、418 | 配布:crates/awop-runner/src/execution/ingress.rs:224、374、crates/awop-runner/src/runtime/installed_vm_task.rs:178 | 旧はprovider許可決定とpolicy snapshotを要求主体の識別子に照合し、不正・不一致を拒否する。配布の確認済みVM経路はproviderPermissionEnvelopeを含むpayloadを拒否し、ingressは旧値をdigestに保持する。provider taskを許可して検証する対応経路は確認できていない。
- 報告（未検証）: 9 | 保留 | 旧:src/security/resource-limit-gate.ts:102、111、195、255 | 配布:crates/awop-runner/src/security/resource_probe.rs:251、258、crates/awop-runner/src/runtime/installed_vm_task.rs:60 | 旧はprobe成功後にCPU・memory wrapperで起動し、timeoutや終了後の未解放を判定する。配布側にprobeとguarded起動はあるが、確認したVM経路はprobe結果を使う一方、start_guardedの実運用呼出元と旧run関数の終了・停止分岐の対応は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/security/resource-limit-policy.ts:186、258、278、314 | 配布:crates/awop-runner/src/security/resource_limits.rs:12、25、42、60、83 | 旧は制限値の検証、probe分類とRunner有効化判定を担う。配布側にも既定値、範囲、3種の証拠とmemory判定がある。全既定値・不正入力・分類理由の一致には分岐ごとの比較が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/security/resource-limit-probe.ts:70、88、157、191、227、253 | 配布:crates/awop-runner/src/security/resource_probe.rs:83、154、201、251、crates/awop-runner/src/runtime/installed_vm_task.rs:65 | CPU超過、memory baseline・超過、実行時間停止を旧版が検証し、probe子プロセスをcleanupする。配布側にも各probeとinstalled VM準備からの呼出しがある。停止失敗やcleanup失敗の全副作用と報告値の差は未照合。
- 報告（未検証）: 12 | 保留 | 旧:src/security/resource-limits.ts:8、25、40、59、78、87 | 配布:crates/awop-runner/src/security/resource_limits.rs:3、37、50、crates/awop-runner/src/security/resource_probe.rs:55、258 | 旧ファイルはpolicy・probe・gateの再公開と結果型をまとめる。配布側は型と処理を複数モジュールに分けている。旧公開面の各利用者と結果フィールドの受渡しの照合が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/security/vm-task-os-boundary.ts:42、91、435、571、942、1288、1307 | 配布:crates/awop-runner/src/security/vm_boundary.rs:33、190、crates/awop-runner/src/security/vm_host_protocol.rs、crates/awop-runner/src/runtime/installed_vm_task.rs:458 | 旧はtest-only activation、固定合成コマンド、Host結果のidentity検証と未解放資源の保持を扱う。配布側にもVM境界と固定Host requestがあるが、認証失敗、停止失敗、Host state保持とworker eventの全分岐の一致には詳細照合が必要。

## Follow-up

- 保留項目について、指定SHAの各失敗分岐と配布側の実際の呼出元を引き続き照合する。
- 通常起動でVM境界が有効になる条件と、testOnly構成が配布経路でどこまで使用されるかを確認する。
