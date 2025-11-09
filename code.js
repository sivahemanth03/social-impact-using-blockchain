import hashlib
import json
import time
from typing import List, Dict, Any, Optional
import datetime


class Block:
    def __init__(self, index: int, timestamp: float, transactions: List[Dict[str, Any]], 
                 previous_hash: str, proof: int = 0):
        """
        Initialize a block in the blockchain
        
        Args:
            index: Position of the block in the chain
            timestamp: Time when the block was created
            transactions: List of transactions included in this block
            previous_hash: Hash of the previous block
            proof: Proof of work number
        """
        self.index = index
        self.timestamp = timestamp
        self.transactions = transactions
        self.previous_hash = previous_hash
        self.proof = proof
        self.hash = self.calculate_hash()
    
    def calculate_hash(self) -> str:
        """Calculate SHA-256 hash of the block"""
        block_string = json.dumps({
            "index": self.index,
            "timestamp": self.timestamp,
            "transactions": self.transactions,
            "previous_hash": self.previous_hash,
            "proof": self.proof
        }, sort_keys=True).encode()
        
        return hashlib.sha256(block_string).hexdigest()
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert block to dictionary for serialization"""
        return {
            "index": self.index,
            "timestamp": datetime.datetime.fromtimestamp(self.timestamp).isoformat(),
            "transactions": self.transactions,
            "previous_hash": self.previous_hash,
            "proof": self.proof,
            "hash": self.hash
        }
    
    def __str__(self) -> str:
        """String representation of the block"""
        return (f"Block #{self.index}\n"
                f"Timestamp: {datetime.datetime.fromtimestamp(self.timestamp)}\n"
                f"Transactions: {len(self.transactions)}\n"
                f"Previous Hash: {self.previous_hash}\n"
                f"Hash: {self.hash}\n"
                f"Proof: {self.proof}")


class SocialImpactBlockchain:
    def __init__(self, difficulty: int = 4):
        """
        Initialize the blockchain
        
        Args:
            difficulty: Number of leading zeros required in the hash for proof of work
        """
        self.chain: List[Block] = []
        self.pending_transactions: List[Dict[str, Any]] = []
        self.difficulty = difficulty
        self.nodes = set()
        
        # Create the genesis block
        self.create_genesis_block()
    
    def create_genesis_block(self) -> None:
        """Create the first block in the chain"""
        genesis_block = Block(0, time.time(), [], "0")
        genesis_block.hash = genesis_block.calculate_hash()
        self.chain.append(genesis_block)
    
    def get_latest_block(self) -> Block:
        """Get the most recent block in the chain"""
        return self.chain[-1]
    
    def add_transaction(self, sender: str, recipient: str, amount: float, 
                        transaction_type: str, metadata: Dict[str, Any] = None) -> int:
        """
        Add a new transaction to pending transactions
        
        Args:
            sender: Address of the sender
            recipient: Address of the recipient
            amount: Amount being transferred
            transaction_type: Type of social impact transaction (e.g., "donation", "grant", "impact_metric")
            metadata: Additional information about the transaction
            
        Returns:
            Index of the block that will contain this transaction
        """
        if metadata is None:
            metadata = {}
            
        transaction = {
            "sender": sender,
            "recipient": recipient,
            "amount": amount,
            "timestamp": time.time(),
            "transaction_type": transaction_type,
            "metadata": metadata
        }
        
        self.pending_transactions.append(transaction)
        return self.get_latest_block().index + 1
    
    def proof_of_work(self, previous_proof: int) -> int:
        """
        Simple proof of work algorithm:
        - Find a number p' such that hash(pp') contains leading 4 zeros, where p is the previous p'
        - p is the previous proof, and p' is the new proof
        
        Args:
            previous_proof: Proof of work from the previous block
            
        Returns:
            New proof of work
        """
        new_proof = 0
        check_proof = False
        
        while check_proof is False:
            hash_operation = hashlib.sha256(f'{previous_proof}{new_proof}'.encode()).hexdigest()
            if hash_operation[:self.difficulty] == '0' * self.difficulty:
                check_proof = True
            else:
                new_proof += 1
                
        return new_proof
    
    def mine_block(self, miner_address: str) -> Block:
        """
        Create a new block and add it to the chain
        
        Args:
            miner_address: Address to receive mining reward
            
        Returns:
            Newly created block
        """
        # Add mining reward
        self.add_transaction(
            sender="0",  # 0 means system generated
            recipient=miner_address,
            amount=1.0,  # Mining reward
            transaction_type="mining_reward"
        )
        
        # Get the previous block
        previous_block = self.get_latest_block()
        previous_proof = previous_block.proof
        
        # Calculate proof of work
        proof = self.proof_of_work(previous_proof)
        
        # Create new block
        new_block = Block(
            index=len(self.chain),
            timestamp=time.time(),
            transactions=self.pending_transactions,
            previous_hash=previous_block.hash,
            proof=proof
        )
        
        # Reset pending transactions
        self.pending_transactions = []
        
        # Add block to chain
        self.chain.append(new_block)
        
        return new_block
    
    def is_chain_valid(self) -> bool:
        """
        Check if the blockchain is valid
        
        Returns:
            True if valid, False otherwise
        """
        for i in range(1, len(self.chain)):
            current_block = self.chain[i]
            previous_block = self.chain[i - 1]
            
            # Check if the current hash is correct
            if current_block.hash != current_block.calculate_hash():
                print("Current hash is incorrect")
                return False
            
            # Check if this block points to the correct previous hash
            if current_block.previous_hash != previous_block.hash:
                print("Previous hash is incorrect")
                return False
            
            # Check if proof of work is correct
            hash_operation = hashlib.sha256(f'{previous_block.proof}{current_block.proof}'.encode()).hexdigest()
            if hash_operation[:self.difficulty] != '0' * self.difficulty:
                print("Proof of work is incorrect")
                return False
                
        return True
    
    def get_transaction_history(self, address: str) -> List[Dict[str, Any]]:
        """
        Get all transactions involving a specific address
        
        Args:
            address: Blockchain address to look up
            
        Returns:
            List of transactions
        """
        transactions = []
        
        for block in self.chain:
            for tx in block.transactions:
                if tx["sender"] == address or tx["recipient"] == address:
                    tx_copy = tx.copy()
                    tx_copy["block_index"] = block.index
                    tx_copy["block_timestamp"] = block.timestamp
                    transactions.append(tx_copy)
                    
        return transactions
    
    def get_impact_metrics(self, metric_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Get all impact metrics recorded on the blockchain
        
        Args:
            metric_type: Optional filter for specific metric types
            
        Returns:
            List of impact metric transactions
        """
        metrics = []
        
        for block in self.chain:
            for tx in block.transactions:
                if tx["transaction_type"] == "impact_metric":
                    if metric_type is None or tx["metadata"].get("metric_type") == metric_type:
                        metrics.append(tx)
                        
        return metrics
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert the blockchain to a dictionary for serialization"""
        return {
            "chain": [block.to_dict() for block in self.chain],
            "pending_transactions": self.pending_transactions,
            "difficulty": self.difficulty,
            "length": len(self.chain)
        }


# Example usage
if __name__ == "__main__":
    # Create blockchain
    impact_chain = SocialImpactBlockchain(difficulty=4)
    
    print("Creating example transactions...")
    
    # Add some example transactions
    impact_chain.add_transaction(
        sender="donor_123",
        recipient="ngo_456",
        amount=1000.0,
        transaction_type="donation",
        metadata={
            "purpose": "Education funding",
            "region": "East Africa",
            "donor_name": "Anonymous"
        }
    )
    
    impact_chain.add_transaction(
        sender="ngo_456",
        recipient="project_789",
        amount=500.0,
        transaction_type="grant",
        metadata={
            "purpose": "School construction",
            "location": "Tanzania",
            "expected_outcome": "Educate 200 children"
        }
    )
    
    impact_chain.add_transaction(
        sender="project_789",
        recipient="0",  # 0 as recipient means it's just recording data
        amount=0.0,
        transaction_type="impact_metric",
        metadata={
            "metric_type": "education",
            "description": "Students enrolled",
            "value": 120,
            "unit": "students",
            "date": "2025-01-15"
        }
    )
    
    # Mine the block to add these transactions to the blockchain
    print("Mining block...")
    block = impact_chain.mine_block(miner_address="validator_001")
    print(f"Block mined: {block}")
    
    # Validate the chain
    print(f"Is blockchain valid? {impact_chain.is_chain_valid()}")
    
    # Show impact metrics
    print("\nImpact Metrics:")
    metrics = impact_chain.get_impact_metrics()
    for metric in metrics:
        print(f"- {metric['metadata']['description']}: {metric['metadata']['value']} {metric['metadata']['unit']}")
