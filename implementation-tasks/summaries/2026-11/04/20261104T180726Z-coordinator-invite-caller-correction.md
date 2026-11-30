# Invite 呼び出し先の訂正

- `route-serialization.ts` の同名 parser は `route-input.ts` から import されている。Invite contract の戻り値変更を直接利用しているという先の判断は誤りだった。
- `confirmation-code-contract.ts` と `confirmation-code-verification-port.ts` は Invite contract の変更対象 validator を直接 import しており、戻り値の対応が必要。
- 根拠: route serialization SHA-256 `9a6d3fe9c5a302688196803af4dfe19e5df8add26d26a2fc831a2d7b99a0f928`、confirmation-code contract SHA-256 `dd97765cf6b75c11f0e0bfc31a39e58bebcd0b2e42b591b907e06300c09c3702`、verification port SHA-256 `e46dfe69b857a417f82f61e5617b41770e27dc40c6c29070a55920143eb1a968`。
- route serialization 自体の修正が必要と断定せず、型検査と対象テストで実際の影響を確認する。
