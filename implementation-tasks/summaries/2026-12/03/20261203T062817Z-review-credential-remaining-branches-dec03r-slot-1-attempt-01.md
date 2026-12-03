# review-credential-remaining-branches-dec03r 実行Summary

- Task: review-credential-remaining-branches-dec03r
- Worker: slot-1
- Attempt: e8ce6d9e-b9bd-45bf-b3df-110259398dda
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-03T06:28:17.628Z

## 実行結果

固定版のソースと指定比較表を読み取り、旧版だけの18ケースと部分比較の2ケースを分類した。同一Rotationインスタンス内の待機は両版にあるが、更新の重複排除と確認後の更新不要時の処理には移植差分がある。同時到着の実行比較は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit} / f25d5bc^{commit}: Runnerリポジトリで両固定版を確認。固定版の対象ソースと指定比較表を読取り分析した。テストは実行していない。

## Findings

- 報告（未検証）: 分類：旧18ケースは同時操作6件、型外またはJavaScript固有8件、保護対象の他機能入口4件。部分比較2件は型外の更新情報が残る。根拠は docs/migrations/rust/2026-11-30-parity/runner-credential-test-scope.tsv。39ケースと87操作を再実行していない。
- 報告（未検証）: 同時操作1・更新中の確認：旧 async-gates.test.ts:174 では更新のFinalize待ちにinspectを投入する。旧 credential-lifecycle.ts:78,81,1223 のインスタンス内Promise列がinspectを待たせる。Rust identity/credential_rotation.rs:78,111,133,256 は同一Rotationのoperation mutexをFinalizeのawaitまで保持し、inspectも同じmutexを待つ。対応済みなのは同一インスタンス内の排他構造であり、同一時刻の実行結果は未比較。
- 報告（未検証）: 同時操作2・更新の重複：旧 async-gates.test.ts:213、credential-lifecycle.ts:1237 は進行中のcurrentRenewalPromiseを後続入力に関係なく共有する。Rust credential_rotation.rs:133,172 はmutex待機後、成功回数、介在操作、世代、入力妥当性、pendingと状態を条件に後続処理を省略する。これは同一Promise共有ではなく、先行失敗や異なる世代などで挙動が異なり得る確認した移植差分。Rustの公開結果も旧更新結果全体ではなくLifecycleState。
- 報告（未検証）: 同時操作3・確認待ちの不正更新：旧 async-gates.test.ts:240、credential-lifecycle.ts:800,1185 は先行inspectの後で入力を検査し、更新不要の省略より先に不正入力を拒否する。Rust credential_rotation.rs:111,133,172,204 も同一mutexを待った後に文字列・世代を検査するが、旧テストの欠落したmetadata構造そのものはRustの引数型で表せない。型付き入力の挙動と旧型外入力の完全一致は未比較。
- 報告（未検証）: 同時操作4・確認待ちの有効更新：旧 async-gates.test.ts:394 と credential-lifecycle.ts:809 では、先行inspect後に更新不要かつpendingなしなら追加のストア・Authority読取りをせず返す。Rust credential_rotation.rs:133,172,183,207 は先行更新の重複省略条件を満たさない場合、pending処理またはストア読取りとAuthority確認へ進む。したがって通常の確認後に更新不要となる条件では、追加読取りがある移植差分。旧テストのProxyによるプロパティ観測順序は型付きRustにそのまま対応しない。
- 報告（未検証）: 同時操作5・更新後の再認証：旧 async-gates.test.ts:280、credential-lifecycle.ts:994,1125,1262 はFinalizeまで待ち、直前の更新資格を保持して同値の再書込みを避ける。Rust credential_reauthentication.rs:23,31,92,114 は同一Rotationのmutexを待ち、更新回数・後続操作数・資格digestで直前更新を識別し、同値なら書き込まない。両者の判定機構は異なり、当該タイミングでの実行比較は未確認。
- 報告（未検証）: 同時操作6・再認証中の世代保存：旧 async-gates.test.ts:317、credential-lifecycle.ts:81,1125,1152 は世代保存完了まで列を保持し、公開結果を凍結してから後続の不正操作を実行する。Rust credential_reauthentication.rs:35,126,141 は同一mutexを世代保存と結果構築まで保持し、値として結果を返す。ただし旧試験の後続 authorizeOperation("INVALID") に対応する型付き公開操作は、この比較範囲で確認できず、試験全体の一致は未確認。
- 報告（未検証）: 型外・JavaScript固有の旧8件：availability-boundaries の ordinary current reads metadata before the clock、reauthentication reports immediate transient failures；pending-rotation-recovery の missing-credential recovery、pending recovery keeps raw metadata；reauthentication の invalid lifecycle inputs；rotation-lifecycle の ACK-loss recovery、PREPARED mismatch、PREPARED parses。getter・Proxy等の観測順や公開入力の不正形状を含み、型付きAPIの同一条件としての比較は未確認。各正式な旧テスト名と分類は runner-credential-test-scope.tsv に記載されている。
- 報告（未検証）: 他機能入口を含む旧4件：availability-boundaries の CLI availability reporting、paused lifecycle does not resume、all protected operation kinds are denied、および pending-rotation-recovery の terminal resolution retries。Rust runtime.rs:277,360,430 には共有lifecycleによる確認呼出しがあるが、これだけで各旧試験の保護対象操作全体の同等性を確定できない。
- 報告（未検証）: 部分比較2件：reauthentication の malformed and credential-colliding rotation handles と rotation-lifecycle の valid server rotation handle は、それぞれ比較表で5操作、4操作を比較済みだが、型外の更新情報が残る。比較済み部分を残条件全体の一致とは扱わない。
- 報告（未検証）: 通常Runnerでの所有権の限界：Rust runtime.rs:838 はRotationをRcで共有し、runtime.rs:1282 は登録世代または資格の変化に伴い新しいRotationへ差し替える。mutexは各Rotationに属するため、異なるインスタンス間の排他をこのコードからは主張できない。runtime.rs:277,360,430 でinspectは確認できたが、同ファイルにRotationのrenew・reauthenticate呼出しは確認できず、通常起動で3操作が同一インスタンスに同時投入される経路は未確認。identity/pairing.rs:183 の登録用再認証は別経路である。

## Follow-up

- なし
