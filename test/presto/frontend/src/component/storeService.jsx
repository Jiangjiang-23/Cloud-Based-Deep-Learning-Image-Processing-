import axios from "axios";

// Function to fetch store data with a timestamp to avoid caching
export const getStore = (timestamp) => {
  return axios
    .get(`http://localhost:5005/store?_=${timestamp}`, {
      // Add timestamp to request URL
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    .then((res) => {
      if (res.status === 200) {
        console.log("Store data fetched successfully:", res.data);
        return res.data;
      }
    })
    .catch((error) => {
      console.error("Error fetching store data:", error);
      throw error;
    });
};

// Function to push updated store data to the backend
export const pushStore = (storeData) => {
  const userToken = localStorage.getItem("token");
  const url = "http://localhost:5005/store";

  return fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ store: storeData }), // Send updated store data
  })
    .then((res) => {
      if (res.ok) {
        console.log("Data pushed successfully!");
        return res.json(); // Return the server response data
      } else {
        console.error("Failed to push data:", res.statusText);
        throw new Error(res.statusText);
      }
    })
    .catch((error) => {
      console.error("Error pushing data:", error);
      throw error;
    });
};

// Function to delete a presentation by ID and update the store data
export const deletePresentation = (id) => {
  return getStore(new Date().getTime()) // Fetch the latest store data with a timestamp to avoid caching
    .then((data) => {
      const storeData = data.store;

      // Delete the specified presentation by ID
      if (storeData[id]) {
        delete storeData[id];
        console.log(`Presentation with ID ${id} deleted.`);
      } else {
        console.warn(`Presentation with ID ${id} not found.`);
        return Promise.reject(`Presentation with ID ${id} not found.`);
      }

      // Push the updated store data back to the server
      return pushStore(storeData);
    })
    .then((response) => {
      console.log("Updated store data pushed successfully.");
      return response; // Return the server response
    })
    .catch((error) => {
      console.error("Error deleting presentation:", error);
      throw error;
    });
};
