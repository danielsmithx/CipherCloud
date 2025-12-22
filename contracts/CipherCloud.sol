// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, eaddress, externalEaddress} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CipherCloud - encrypted messaging powered by Zama FHE
/// @notice Stores off-chain encrypted payloads with an FHE-protected decryption key
contract CipherCloud is ZamaEthereumConfig {
    struct EncryptedMessage {
        address sender;
        address recipient;
        string ciphertext;
        eaddress encryptedEphemeralAddress;
        uint256 timestamp;
    }

    mapping(address => EncryptedMessage[]) private _inbox;

    event MessageSent(address indexed sender, address indexed recipient, uint256 index, uint256 timestamp);

    /// @notice Store an encrypted message for a recipient
    /// @param recipient Receiver wallet
    /// @param ciphertext Message encrypted off-chain with the ephemeral address
    /// @param encryptedEphemeralAddress FHE encrypted ephemeral address handle
    /// @param inputProof Proof produced by the relayer for the encrypted handle
    function sendMessage(
        address recipient,
        string calldata ciphertext,
        externalEaddress encryptedEphemeralAddress,
        bytes calldata inputProof
    ) external {
        require(recipient != address(0), "Recipient required");
        require(bytes(ciphertext).length > 0, "Ciphertext required");

        eaddress validatedEphemeral = FHE.fromExternal(encryptedEphemeralAddress, inputProof);

        EncryptedMessage memory payload = EncryptedMessage({
            sender: msg.sender,
            recipient: recipient,
            ciphertext: ciphertext,
            encryptedEphemeralAddress: validatedEphemeral,
            timestamp: block.timestamp
        });

        _inbox[recipient].push(payload);

        eaddress storedHandle = payload.encryptedEphemeralAddress;
        FHE.allowThis(storedHandle);
        FHE.allow(storedHandle, recipient);
        FHE.allow(storedHandle, msg.sender);

        emit MessageSent(msg.sender, recipient, _inbox[recipient].length - 1, block.timestamp);
    }

    /// @notice Returns the number of messages stored for a user
    /// @param user Address that owns the inbox
    function getMessageCount(address user) external view returns (uint256) {
        return _inbox[user].length;
    }

    /// @notice Returns a single message stored for a user
    /// @param user Address that owns the inbox
    /// @param index Position in the user's inbox
    function getMessage(address user, uint256 index) external view returns (EncryptedMessage memory) {
        require(index < _inbox[user].length, "Invalid message index");
        return _inbox[user][index];
    }
}
